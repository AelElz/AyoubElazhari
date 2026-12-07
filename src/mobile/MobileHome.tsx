"use client";

import Link from "next/link";
import { CoolLink } from "@/components/CoolLink";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from "react";
import { about, contactPrint, cool, hero, nav, portrait, portraitLinks, services, site } from "@/content/site";
import { media } from "@/lib/media";
import { doneReturn, peekSpot } from "@/lib/returnSpot";
import { revealPage } from "@/lib/pageBlur";
import { VeilLink } from "@/components/VeilLink";
import "./mobile.css";

/*
 * The phone version of the home page. No WebGL, no smooth-scroll library and
 * no pinned sections: native scrolling, CSS transitions, one passive scroll
 * listener and one IntersectionObserver. Images are small copies made for
 * phones (public/images/m), and the background video loads after first paint.
 */

const PHONE = "(max-width: 767px)";
/** 1×1 transparent gif: wide screens get this instead of the phone poster. */
const BLANK = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

const pad = (n: number) => String(n).padStart(2, "0");
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const vars = (v: Record<string, number | string>) => v as CSSProperties;

/** Cards around the figure: 2 decorative ones by the head, then the 4 project links down the body. */
const DECOR = [
  { img: "desk", cls: "d0" },
  { img: "crowd", cls: "d1" },
];
const PROJECTS = portraitLinks.map((p, i) => ({
  ...p,
  img: p.image.split("/").pop()!.replace(/\.\w+$/, ""),
  cls: `p${i}`,
}));

const MENU = nav.map((n) => ({ ...n, id: `m-${n.target}` }));

/** The opening intro plays once per visit (not again after client-side navigation). */
let introPlayed = false;
/** How long the intro runs (matches the CSS timeline in mobile.css). */
const INTRO_MS = 4150;
const NAME = site.name.split(" ");
const NAME_LEN = NAME.join("").length;

/** Page position of an element, ignoring CSS transforms (the hero lines are mid-animation). */
function layoutCenter(n: HTMLElement) {
  let x = 0;
  let y = 0;
  for (let e: HTMLElement | null = n; e; e = e.offsetParent as HTMLElement | null) {
    x += e.offsetLeft;
    y += e.offsetTop;
  }
  return { x: x + n.offsetWidth / 2, y: y + n.offsetHeight / 2, w: n.offsetWidth };
}

export function MobileHome() {
  const root = useRef<HTMLElement>(null);
  const header = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const sheetEl = useRef<HTMLElement>(null);
  const loaderStar = useRef<HTMLSpanElement>(null);

  // The intro is in the server HTML, so it covers the page from the very first paint.
  const [intro, setIntro] = useState(() => !introPlayed);
  const [loader, setLoader] = useState(intro);

  const [active, setActive] = useState(0);
  const [sheet, setSheet] = useState<number | null>(null);
  const [shown, setShown] = useState(0); // service shown in the sheet (kept while it slides away)
  const [menu, setMenu] = useState(false);

  /* Back from a project page: no intro, straight to the spot the visitor left from. */
  useEffect(() => {
    if (!window.matchMedia(PHONE).matches) return;
    const spot = peekSpot();
    if (!spot) {
      revealPage(); // came in through the blur cut: come into focus
      return;
    }
    introPlayed = true;
    setIntro(false);
    setLoader(false);
    const raf = requestAnimationFrame(() => {
      const y = spot.w === window.innerWidth ? spot.y : (document.getElementById("m-projects")?.offsetTop ?? 0);
      window.scrollTo({ top: y, behavior: "instant" });
      doneReturn();
      revealPage(); // back in place under the blur: come into focus
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  /*
   * Opening intro (CSS timeline in mobile.css): a silver star turns in on black,
   * the name engraves around it, then the black lifts and the star flies to its
   * spot beside "ideas". JS only aims the flight and holds the scroll.
   */
  useEffect(() => {
    if (!intro) return;
    const html = document.documentElement;
    const skip = !window.matchMedia(PHONE).matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (skip) {
      introPlayed = true;
      setLoader(false);
      return;
    }
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    html.classList.add("m-intro");
    const aim = () => {
      const star = loaderStar.current;
      const target = root.current?.querySelector<HTMLElement>(".m-hero-star");
      if (!star || !target) return;
      const t = layoutCenter(target);
      star.style.setProperty("--tx", `${(t.x - window.innerWidth / 2).toFixed(1)}px`);
      star.style.setProperty("--ty", `${(t.y - window.innerHeight / 2).toFixed(1)}px`);
      star.style.setProperty("--ts", (t.w / star.offsetWidth).toFixed(3));
    };
    aim();
    // the script font can change the line widths: aim again once it is in
    document.fonts?.ready.then(aim);
    const done = window.setTimeout(() => {
      introPlayed = true;
      html.classList.remove("m-intro");
      setLoader(false);
    }, INTRO_MS);
    return () => {
      window.clearTimeout(done);
      html.classList.remove("m-intro");
    };
  }, [intro]);

  /* Scroll lock while the menu or the sheet is open. */
  useEffect(() => {
    const lock = menu || sheet !== null;
    document.documentElement.classList.toggle("m-locked", lock);
    return () => document.documentElement.classList.remove("m-locked");
  }, [menu, sheet]);

  /* Everything scroll-related, only while the phone layout is the one on screen. */
  useEffect(() => {
    const mq = window.matchMedia(PHONE);
    let stop: (() => void) | null = null;

    const start = () => {
      const el = root.current!;
      el.classList.add("m-js");
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      // 1. Reveal on scroll: add .is-in once, then forget the element.
      const io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (!e.isIntersecting) continue;
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        },
        { rootMargin: "0px 0px -10% 0px", threshold: 0.12 },
      );
      el.querySelectorAll("[data-reveal]").forEach((n) => io.observe(n));

      // 2. Background video: after the page has painted, never before.
      const v = video.current;
      let videoTimer = 0;
      const loadVideo = () => {
        if (!v || reduce || v.src) return;
        v.src = media("/video/background-720.mp4");
        v.addEventListener("playing", () => v.classList.add("is-on"), { once: true });
        v.play().catch(() => {});
      };
      if (document.readyState === "complete") videoTimer = window.setTimeout(loadVideo, 400);
      else window.addEventListener("load", () => (videoTimer = window.setTimeout(loadVideo, 400)), { once: true });

      // 3. One passive scroll listener, at most once per frame, writing CSS variables only.
      const dark = el.querySelector<HTMLElement>(".m-dark")!;
      const print = el.querySelector<HTMLElement>(".m-print")!;
      const paper = el.querySelector<HTMLElement>(".m-portrait")!;
      const figure = el.querySelector<HTMLElement>(".m-figure")!;
      const foot = el.querySelector<HTMLElement>(".m-footer")!;
      let ticking = false;
      let last = "";
      const update = () => {
        ticking = false;
        const vh = window.innerHeight;
        const y = window.scrollY;
        // hero: 0 at the top → 1 once a screen has scrolled; the background frosts with it
        const hp = clamp01(y / (vh * 0.9));
        dark.style.setProperty("--hp", hp.toFixed(3));
        // the video only plays while it can be seen sharp
        const darkBottom = dark.getBoundingClientRect().bottom;
        if (v && v.src) {
          const want = hp < 0.98 && darkBottom > 0;
          if (want && v.paused) v.play().catch(() => {});
          else if (!want && !v.paused) v.pause();
        }
        // contact print: the negative develops into the positive as it scrolls up
        const pr = print.getBoundingClientRect();
        if (pr.top < vh && pr.bottom > 0) {
          const t = reduce ? 1 : clamp01((vh * 0.8 - pr.top) / (vh * 0.8));
          print.style.setProperty("--exposed", `${(-9 + t * 109).toFixed(1)}%`);
        }
        // portrait: progress of the figure through the screen, for the card parallax
        const fr = figure.getBoundingClientRect();
        if (fr.top < vh && fr.bottom > 0 && !reduce) {
          const pp = clamp01((vh - fr.top) / (vh + fr.height));
          figure.style.setProperty("--pp", pp.toFixed(3));
        }
        // header colours: dark text on the white portrait page
        const h = 30;
        const theme = paper.getBoundingClientRect().top <= h && foot.getBoundingClientRect().top > h ? "paper" : "dark";
        if (theme !== last) {
          last = theme;
          header.current?.classList.toggle("on-paper", theme === "paper");
        }
      };
      const onScroll = () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(update);
        }
      };
      update();
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll, { passive: true });

      stop = () => {
        io.disconnect();
        window.clearTimeout(videoTimer);
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
        v?.pause();
      };
    };

    const sync = () => {
      stop?.();
      stop = null;
      if (mq.matches) start();
    };
    sync();
    mq.addEventListener("change", sync);
    return () => {
      mq.removeEventListener("change", sync);
      stop?.();
    };
  }, []);

  /* Service cards: which one is in front, for the counter and the dots. */
  const onTrack = useCallback(() => {
    const t = track.current;
    if (!t) return;
    const card = t.firstElementChild as HTMLElement | null;
    if (!card) return;
    const step = card.offsetWidth + parseFloat(getComputedStyle(t).columnGap || "0");
    const i = Math.round(t.scrollLeft / step);
    setActive((a) => (a === i ? a : Math.min(services.length - 1, Math.max(0, i))));
  }, []);

  const toCard = (i: number) => {
    const t = track.current;
    const card = t?.children[i] as HTMLElement | undefined;
    if (!t || !card) return;
    t.scrollTo({ left: card.offsetLeft - t.offsetLeft - parseFloat(getComputedStyle(t).scrollPaddingLeft || "0"), behavior: "smooth" });
  };

  const go = (id: string) => {
    setMenu(false);
    // after the lock is released, so the page can scroll
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const openSheet = (i: number) => {
    setShown(i);
    setSheet(i);
  };
  const closeSheet = () => setSheet(null);

  useEffect(() => {
    if (sheet === null && !menu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setSheet(null);
      setMenu(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sheet, menu]);

  /* Drag the sheet down by its handle to close it. */
  const drag = useRef<{ y: number; t: number; dy: number } | null>(null);
  const onGrabDown = (e: RPointerEvent<HTMLDivElement>) => {
    // a tap on the close button is a tap, not the start of a drag
    if ((e.target as Element).closest("button")) return;
    drag.current = { y: e.clientY, t: performance.now(), dy: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
    sheetEl.current?.classList.add("is-dragging");
  };
  const onGrabMove = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || !sheetEl.current) return;
    d.dy = Math.max(0, e.clientY - d.y);
    // a little resistance, so it feels like it is held by a spring
    sheetEl.current.style.transform = `translate3d(0, ${d.dy * 0.92}px, 0)`;
  };
  const onGrabUp = () => {
    const d = drag.current;
    const s = sheetEl.current;
    drag.current = null;
    if (!d || !s) return;
    s.classList.remove("is-dragging");
    s.style.transform = "";
    const speed = d.dy / Math.max(1, performance.now() - d.t);
    if (d.dy > 110 || speed > 0.6) closeSheet();
  };

  const sv = services[shown];
  const next = services[(shown + 1) % services.length];

  return (
    <main className={`m-home${intro ? " has-intro" : ""}`} ref={root}>
      {loader && (
        <div className="m-loader" aria-hidden>
          <span className="m-lblack" />
          <p className="m-lword">
            {NAME.map((word, w) => {
              const before = NAME.slice(0, w).join("").length;
              return (
                <span key={word} className="m-lw">
                  {word.split("").map((ch, i) => (
                    <span key={i} className="m-lch" style={vars({ "--c": Math.abs(before + i - (NAME_LEN - 1) / 2) })}>
                      {ch}
                    </span>
                  ))}
                </span>
              );
            })}
          </p>
          <span className="m-lstar" ref={loaderStar}>
            <span className="m-lstar-flip">
              <span className="m-lstar-metal" />
              <span className="m-lstar-white" />
            </span>
          </span>
        </div>
      )}

      {/* ── Header ── */}
      <header className="m-header" ref={header}>
        <button className="m-logo" onClick={() => go("m-top")} aria-label={`${site.name}, back to top`}>
          <span className="m-logo-star" aria-hidden />
          <span>{site.shortName}</span>
        </button>
        <button
          className={`m-menu-btn${menu ? " is-open" : ""}`}
          onClick={() => setMenu((o) => !o)}
          aria-expanded={menu}
          aria-controls="m-menu"
        >
          <span className="m-menu-label">{menu ? "Close" : "Menu"}</span>
          <span className="m-burger" aria-hidden>
            <i />
            <i />
          </span>
        </button>
      </header>

      <nav id="m-menu" className={`m-menu${menu ? " is-open" : ""}`} aria-label="Main" inert={!menu}>
        <ol>
          {MENU.map((n, i) => (
            <li key={n.target} style={vars({ "--i": i })}>
              <button onClick={() => go(n.id)}>
                <span className="m-menu-n">{pad(i + 1)}</span>
                {n.label}
              </button>
            </li>
          ))}
          <li style={vars({ "--i": MENU.length })}>
            <Link href="/work" onClick={() => setMenu(false)}>
              <span className="m-menu-n">{pad(MENU.length + 1)}</span>
              all projects <span aria-hidden>↗</span>
            </Link>
          </li>
          <li style={vars({ "--i": MENU.length + 1 })}>
            <Link href={cool.href} onClick={() => setMenu(false)}>
              <span className="m-menu-n">{pad(MENU.length + 2)}</span>
              {cool.label} <span aria-hidden>↗</span>
            </Link>
          </li>
        </ol>
        <p className="m-menu-foot" style={vars({ "--i": MENU.length + 2 })}>
          <a href={`mailto:${site.email}`}>{site.email}</a>
        </p>
      </nav>

      {/* ── Dark part: hero, about and services over the (frosting) video ── */}
      <div className="m-dark">
        <div className="m-media" aria-hidden>
          <picture>
            <source media="(min-width: 768px)" srcSet={BLANK} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="m-poster" src="/images/m/hero-poster.jpg" alt="" fetchPriority="high" decoding="async" />
          </picture>
          <video ref={video} className="m-video" muted loop playsInline preload="none" />
          <div className="m-frost" />
          <div className="m-shade" />
        </div>

        <section className="m-hero" id="m-top" aria-label="Introduction">
          <div className="m-hero-inner">
            <p className="m-kicker m-in" style={vars({ "--i": 0 })}>{hero.kicker}</p>
            <h1 className="m-hero-title">
              <span className="m-in" style={vars({ "--i": 1 })}>
                <span className="m-l1">
                  <span className="script">S</span>
                  {hero.mobileIdeas}
                  <span className="m-hero-star" aria-hidden />
                </span>
              </span>{" "}
              <span className="m-in" style={vars({ "--i": 2 })}>{hero.mobileDeserve}</span>{" "}
              <span className="m-in" style={vars({ "--i": 3 })}>
                {hero.mobileBecome} <span className="script">{hero.mobileReal}</span>
              </span>
            </h1>
            <button className="m-glass m-in" style={vars({ "--i": 5 })} onClick={() => go("m-about")}>
              {hero.cta}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/figma/f1-arrow-btn.svg" alt="" width={16} height={16} />
            </button>
          </div>
        </section>

        <section className="m-about" id="m-about" aria-labelledby="m-about-title">
          <span className="m-about-star" aria-hidden />
          <h2 className="m-about-title" id="m-about-title">
            <span data-reveal>Ayoub</span> <span data-reveal style={vars({ "--d": 0.08 })}>Elazhari</span>
          </h2>
          <span className="m-rule" data-reveal style={vars({ "--d": 0.15 })} />
          <p className="m-about-copy" data-reveal style={vars({ "--d": 0.2 })}>
            {about.map((seg, i) => (seg.b ? <b key={i}>{seg.t}</b> : <span key={i}>{seg.t}</span>))}
          </p>
        </section>

        <section className="m-work" id="m-work" aria-labelledby="m-work-title">
          <div className="m-work-head">
            <h2 id="m-work-title" data-reveal>
              What I <span className="script">work</span>
            </h2>
            <p className="m-count" data-reveal style={vars({ "--d": 0.1 })} aria-hidden>
              <span key={active} className="m-count-n">{pad(active + 1)}</span> / {pad(services.length)}
            </p>
          </div>
          <div className="m-track" ref={track} onScroll={onTrack} data-reveal="track">
            {services.map((s, i) => (
              <article key={s.n} className="m-card" style={vars({ "--d": Math.min(i, 3) * 0.09 })} aria-label={`${s.n} ${s.title}`}>
                <p className="m-card-num" aria-hidden>{s.n}</p>
                <h3 className="m-card-title">{s.title}</h3>
                <p className="m-card-desc">{s.desc}</p>
                <button className="m-card-btn" onClick={() => openSheet(i)} aria-haspopup="dialog">
                  Explore more <span aria-hidden>↗</span>
                </button>
              </article>
            ))}
          </div>
          <div className="m-dots" role="group" aria-label="Services">
            {services.map((s, i) => (
              <button
                key={s.n}
                className={i === active ? "is-on" : ""}
                onClick={() => toCard(i)}
                aria-label={`${s.n} ${s.title}`}
                aria-current={i === active}
              />
            ))}
          </div>
        </section>
      </div>

      {/* ── Contact print ── */}
      <section className="contact-print m-print" aria-labelledby="m-print-title">
        <div className="print-layout">
          <div className="print-text">
            <h2 className="print-title" id="m-print-title" data-reveal>
              {contactPrint.title} <span className="script">{contactPrint.script}</span>
            </h2>
            <p className="print-note" data-reveal style={vars({ "--d": 0.1 })}>{contactPrint.note}</p>
          </div>
          <figure className="print-sheet" data-reveal="print">
            <div className="print-image">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/m/contact-print.webp" width="900" height="506" loading="lazy" decoding="async" alt={contactPrint.alt} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="print-negative" src="/images/m/contact-print.webp" width="900" height="506" loading="lazy" decoding="async" alt="" />
            </div>
            <figcaption className="print-caption">
              {contactPrint.caption}
              <span className="print-tones" aria-hidden="true" />
            </figcaption>
          </figure>
        </div>
      </section>

      {/* ── Portrait and projects ── */}
      <section className="m-portrait" id="m-projects" aria-labelledby="m-portrait-title">
        <header className="m-p-head">
          <h2 id="m-portrait-title" data-reveal>{portrait.title}</h2>
          <p className="script" data-reveal style={vars({ "--d": 0.12 })}>{portrait.script}</p>
        </header>

        <div className="m-figure">
          <span className="m-gstar g0" data-reveal="pop" aria-hidden />
          <span className="m-gstar g1" data-reveal="pop" style={vars({ "--d": 0.1 })} aria-hidden />
          <span className="m-gstar g2" data-reveal="pop" aria-hidden />
          <span className="m-gstar g3" data-reveal="pop" aria-hidden />
          <span className="m-ground" aria-hidden />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="m-figure-img"
            src="/images/m/portrait.webp"
            width="900"
            height="1599"
            loading="lazy"
            decoding="async"
            alt="Ayoub in a black hoodie and white trousers, looking up."
          />
          {DECOR.map((c, i) => (
            <span key={c.img} className={`m-pcard ${c.cls}`} data-reveal="card3d" style={vars({ "--d": i * 0.1 })} aria-hidden>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/images/m/${c.img}.webp`} alt="" loading="lazy" decoding="async" />
            </span>
          ))}
          <Link className="m-more" href="/work" data-reveal="more">
            {portrait.more}
            <span className="m-more-icon" aria-hidden>↗</span>
          </Link>
          {PROJECTS.map((p) => (
            <VeilLink key={p.slug} href={`/work/${p.slug}`} className={`m-pcard is-link ${p.cls}`} data-reveal="card3d">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/images/m/${p.img}.webp`} alt="" loading="lazy" decoding="async" />
              <span className="m-pcard-label">
                {p.service.title} <span aria-hidden>↗</span>
              </span>
            </VeilLink>
          ))}
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="footer m-footer" id="m-contact">
        <div className="footer-top">
          <p className="footer-lead" data-reveal>
            Some ideas deserve to become <span className="script">real</span>. Let’s build yours.
          </p>
          <div className="footer-actions" data-reveal style={vars({ "--d": 0.1 })}>
            <a className="ghost-btn" href={`mailto:${site.email}`}>
              Let’s work together
            </a>
            <button className="ghost-btn" onClick={() => go("m-top")}>
              Back to top
            </button>
          </div>
        </div>
        <ul className="footer-contact" aria-label="Contact" data-reveal>
          <li>
            <span className="footer-contact-label">Email</span>
            <a href={`mailto:${site.email}`}>{site.email}</a>
          </li>
          {site.socials.map((s) => (
            <li key={s.href}>
              <span className="footer-contact-label">{s.label}</span>
              <a href={s.href} target="_blank" rel="noreferrer">
                {s.handle} <span aria-hidden>↗</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="wordmark m-wordmark" aria-label={site.name} data-reveal="wordmark">
          <span className="wordmark-star" aria-hidden />
          <span className="wordmark-text" aria-hidden>
            {site.shortName.split("").map((c, i) => (
              <span key={i} className="ch" style={vars({ "--c": i })}>
                {c === " " ? "\u00a0" : c}
              </span>
            ))}
          </span>
          <span className="wordmark-star" aria-hidden />
        </p>
        <div className="footer-bottom" data-reveal>
          <span>
            © 2026 {site.name} · {site.role} · {site.location}
          </span>
          <nav aria-label="Footer">
            <button onClick={() => go("m-about")}>about</button>
            <button onClick={() => go("m-work")}>work</button>
            <CoolLink />
          </nav>
        </div>
      </footer>

      {/* ── Service sheet (opens from "Explore more") ── */}
      <div className={`m-sheet-wrap${sheet !== null ? " is-open" : ""}`} inert={sheet === null}>
        <div className="m-scrim" onClick={closeSheet} aria-hidden />
        <aside className="m-sheet" ref={sheetEl} role="dialog" aria-modal="true" aria-labelledby="m-sheet-title">
          <div
            className="m-grab"
            onPointerDown={onGrabDown}
            onPointerMove={onGrabMove}
            onPointerUp={onGrabUp}
            onPointerCancel={onGrabUp}
          >
            <span className="m-grab-bar" aria-hidden />
            <p className="m-sheet-eyebrow">
              <span>{sv.n}</span>
              <span className="m-sheet-rule" />
              <span>{pad(services.length)}</span>
            </p>
            <button className="m-sheet-x" onClick={closeSheet} aria-label="Close">
              <span aria-hidden>×</span>
            </button>
          </div>
          <div className="m-sheet-body" key={shown}>
            <h3 className="m-sheet-title" id="m-sheet-title">{sv.title}</h3>
            <p className="m-sheet-desc">{sv.desc}</p>
            <p className="m-sheet-h">
              My <span className="script">journey</span>
            </p>
            <ol className="m-steps">
              {sv.journey.map((step, k) => (
                <li key={step.label} className="m-step" style={vars({ "--k": k })}>
                  <span className="m-step-n">{pad(k + 1)}</span>
                  <span className="m-step-copy">
                    <span className="m-step-label">{step.label}</span>
                    <span className="m-step-text">{step.text}</span>
                  </span>
                </li>
              ))}
            </ol>
            {!!sv.photos?.length && (
              <div className="m-photos">
                {sv.photos.map((ph) => (
                  <figure key={ph.src}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={ph.src} alt={ph.alt} loading="lazy" />
                    {ph.caption && <figcaption>{ph.caption}</figcaption>}
                  </figure>
                ))}
              </div>
            )}
            <div className="m-sheet-foot">
              <button className="m-sheet-back" onClick={closeSheet}>
                Back to cards
              </button>
              <button
                className="m-sheet-next"
                onClick={() => {
                  const n = (shown + 1) % services.length;
                  setShown(n);
                  setSheet(n);
                  toCard(n);
                }}
              >
                <span className="m-sheet-next-k">Next</span>
                {next.title} <span aria-hidden>→</span>
              </button>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
