"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import { site } from "@/content/site";
import { BackHome } from "@/components/BackHome";
import { workCategories as CATS, workPage, type ImageItem, type VideoItem, type WorkCategory, type WorkItem } from "@/content/work";

type Media = VideoItem | ImageItem;
/** What the viewer shows: a list it can step through, and the project name for grouped screens. */
type Viewer = { list: Media[]; index: number; group?: string };

/*
 * /work — "More of my work".
 * The categories stand on a concave 3D arc (the viewer sits inside the curve).
 * Clicking a card grows its cover from the card's box to the full screen, the
 * cover dims into a backdrop and the gallery materialises on top (blur + scale,
 * like the rest of the site). Closing runs the same path back into the card.
 */

const blur = (px: number) => `blur(${px}px)`;
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type Pending = { mode: "open" | "switch"; from?: number } | null;

export function WorkIndex() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const tilt = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLButtonElement | null)[]>([]);
  const gallery = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<HTMLDivElement>(null);
  const viewerBox = useRef<HTMLDivElement>(null);

  const [open, setOpen] = useState<number | null>(null);
  const [viewer, setViewer] = useState<Viewer | null>(null);
  const pending = useRef<Pending>(null);
  const busy = useRef(false);
  const pushed = useRef(false);
  const tileFrom = useRef<DOMRect | null>(null);

  const cat = open == null ? null : CATS[open];

  /* ── Intro: headline, cards (centre first) and pillars materialise ──
   * The server HTML keeps these hidden (data-intro="wait" in work.css), so
   * nothing flashes before the animation. It starts once the fonts and the
   * card covers are ready, so no font swap or image pop lands mid-move. */
  useLayoutEffect(() => {
    const el = root.current!;
    const q = gsap.utils.selector(el);
    let tl: gsap.core.Timeline | null = null;
    const ctx = gsap.context(() => {
      if (reduced()) {
        tl = gsap.timeline({ paused: true })
          .from(q(".w-in, .w-card-face, .w-pillar"), { opacity: 0, duration: 0.5, stagger: 0.03 });
      } else {
        tl = gsap.timeline({ paused: true, defaults: { ease: "power3.out" } })
          .from(q(".w-in"), { opacity: 0, y: 34, filter: blur(12), duration: 1, stagger: 0.08, clearProps: "filter" }, 0)
          .from(q(".w-card-face"), {
            opacity: 0,
            y: 70,
            scale: 0.9,
            duration: 1.2,
            ease: "expo.out",
            stagger: { each: 0.08, from: "center" },
            clearProps: "transform",
          }, 0.25)
          .from(q(".w-pillar"), { opacity: 0, y: 20, duration: 0.8, stagger: 0.08 }, 0.8);
      }
      // from() has already set the start state inline, so the CSS guard can go.
      el.dataset.intro = "run";
    }, el);

    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      tl?.play();
    };
    const covers = q(".w-card-media").filter((m): m is HTMLImageElement => m instanceof HTMLImageElement);
    const ready = Promise.all([
      document.fonts?.ready,
      ...covers.map((img) => (img.complete ? null : img.decode().catch(() => null))),
    ]);
    ready.then(() => requestAnimationFrame(start));
    const cap = window.setTimeout(start, 900); // never hold the page longer than this

    return () => {
      window.clearTimeout(cap);
      ctx.revert();
    };
  }, []);

  /* ── Pointer: the arc turns a little towards the cursor ── */
  useEffect(() => {
    const t = tilt.current!;
    if (reduced() || !window.matchMedia("(pointer: fine)").matches) return;
    const ry = gsap.quickTo(t, "rotationY", { duration: 1.4, ease: "power3.out" });
    const rx = gsap.quickTo(t, "rotationX", { duration: 1.4, ease: "power3.out" });
    const move = (e: PointerEvent) => {
      ry(((e.clientX / window.innerWidth) - 0.5) * -7);
      rx(((e.clientY / window.innerHeight) - 0.5) * 3);
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, []);

  /* ── Open / close / switch ── */
  const fitCoverTo = (i: number) => {
    const r = cards.current[i]!.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height, borderRadius: 22 };
  };

  const openCategory = useCallback((i: number, push = true) => {
    if (busy.current) return;
    busy.current = true;
    pending.current = { mode: "open" };
    if (push) {
      history.pushState({ work: CATS[i].slug }, "", `/work?c=${CATS[i].slug}`);
      pushed.current = true;
    }
    setOpen(i);
  }, []);

  const closeCategory = useCallback((fromHistory = false) => {
    if (open == null || busy.current) return;
    busy.current = true;
    if (!fromHistory) {
      if (pushed.current) {
        pushed.current = false;
        history.back(); // popstate comes back here with fromHistory = true, but busy blocks it
      } else {
        history.replaceState(null, "", "/work");
      }
    }
    const i = open;
    const q = gsap.utils.selector(gallery.current);
    const fast = reduced();
    const card = cards.current[i]!;
    const tl = gsap.timeline({
      defaults: { ease: "expo.inOut" },
      onComplete: () => {
        gsap.set([cover.current, gallery.current], { clearProps: "all" });
        document.documentElement.classList.remove("w-locked");
        stage.current!.inert = false;
        busy.current = false;
        setOpen(null);
        card.focus({ preventScroll: true });
      },
    });
    if (fast) tl.timeScale(3);
    tl.to(q(".g-anim"), { opacity: 0, y: 24, filter: blur(10), duration: 0.45, stagger: 0.02, ease: "power2.in" }, 0)
      .to(cover.current, { opacity: 1, filter: blur(0), scale: 1, duration: 0.5, ease: "power2.inOut" }, 0.1)
      .to(q(".wg-bg"), { opacity: 0, duration: 0.6, ease: "power2.inOut" }, 0.55)
      .to(cover.current, { ...fitCoverTo(i), duration: 1, ease: "expo.inOut" }, 0.45)
      .to(stage.current, { opacity: 1, scale: 1, filter: blur(0), duration: 0.9, ease: "power3.inOut" }, 0.65)
      .set(card, { opacity: 1 }, 1.3)
      .to(cover.current, { opacity: 0, duration: 0.25, ease: "none" }, 1.3);
  }, [open]);

  const switchCategory = useCallback((to: number) => {
    if (open == null || busy.current || to === open) return;
    busy.current = true;
    const from = open;
    history.replaceState({ work: CATS[to].slug }, "", `/work?c=${CATS[to].slug}`);
    const q = gsap.utils.selector(gallery.current);
    gsap.timeline({
      onComplete: () => {
        pending.current = { mode: "switch", from };
        scroller.current!.scrollTop = 0;
        setOpen(to);
      },
    })
      .to(q(".g-anim"), { opacity: 0, y: -24, filter: blur(10), duration: 0.45, stagger: 0.02, ease: "power2.in" }, 0)
      .to(cover.current, { opacity: 0, duration: 0.45, ease: "power2.in" }, 0);
  }, [open]);

  // Runs after React has rendered the gallery for `open`.
  useLayoutEffect(() => {
    const p = pending.current;
    if (open == null || !p) return;
    pending.current = null;
    const g = gallery.current!;
    const q = gsap.utils.selector(g);
    const fast = reduced();
    const contentIn = {
      opacity: 1, y: 0, scale: 1, filter: blur(0), duration: 0.9, stagger: 0.05, ease: "power3.out",
    };
    const contentFrom = { opacity: 0, y: 40, scale: 0.97, filter: blur(14) };
    const backdrop = { opacity: 0.32, filter: blur(26), scale: 1.08 };

    if (p.mode === "switch") {
      if (p.from != null) gsap.set(cards.current[p.from], { opacity: 1 });
      gsap.set(cards.current[open], { opacity: 0 });
      gsap.timeline({ onComplete: () => void (busy.current = false) })
        .fromTo(cover.current, { ...backdrop, opacity: 0, scale: 1.14 }, { ...backdrop, duration: 0.9, ease: "power2.out" }, 0)
        .fromTo(q(".g-anim"), contentFrom, contentIn, 0.1);
      return;
    }

    document.documentElement.classList.add("w-locked");
    stage.current!.inert = true;
    const card = cards.current[open]!;
    const tl = gsap.timeline({
      defaults: { ease: "expo.inOut" },
      onComplete: () => {
        busy.current = false;
        q<HTMLElement>(".wg-back")[0]?.focus({ preventScroll: true });
      },
    });
    if (fast) tl.timeScale(3);
    tl.set(g, { visibility: "visible" })
      .set(cover.current, { ...fitCoverTo(open), opacity: 0 })
      .set(q(".g-anim"), contentFrom)
      .to(cover.current, { opacity: 1, duration: 0.18, ease: "none" }, 0)
      .set(card, { opacity: 0 }, 0.18)
      .to(stage.current, { opacity: 0, scale: 0.94, filter: blur(14), duration: 0.9, ease: "power3.inOut" }, 0)
      .fromTo(q(".wg-bg"), { opacity: 0 }, { opacity: 1, duration: 0.7, ease: "power2.inOut" }, 0.1)
      .to(cover.current, {
        left: 0, top: 0, width: window.innerWidth, height: window.innerHeight, borderRadius: 0, duration: 1.1,
      }, 0.05)
      .to(cover.current, { ...backdrop, duration: 0.9, ease: "power2.inOut" }, 0.85)
      .to(q(".g-anim"), contentIn, 0.95);
  }, [open]);

  /* ── Deep link (?c=design) and the browser back button ── */
  useEffect(() => {
    const slug = new URLSearchParams(location.search).get("c");
    const i = CATS.findIndex((c) => c.slug === slug);
    if (i >= 0) {
      const id = window.setTimeout(() => openCategory(i, false), 900);
      return () => window.clearTimeout(id);
    }
  }, [openCategory]);

  useEffect(() => {
    const onPop = () => {
      const slug = new URLSearchParams(location.search).get("c");
      const i = CATS.findIndex((c) => c.slug === slug);
      if (i < 0) {
        pushed.current = false;
        closeCategory(true);
      } else if (open == null) openCategory(i, false);
      else if (i !== open) switchCategory(i);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [open, openCategory, closeCategory, switchCategory]);

  /* ── Viewer (lightbox for one film or design) ── */
  const openViewer = (it: WorkItem, k: number, tile: HTMLElement) => {
    tileFrom.current = tile.getBoundingClientRect();
    if (it.kind === "project") setViewer({ list: it.images, index: 0, group: it.title });
    else setViewer({ list: cat!.items.filter((x): x is Media => x.kind !== "project"), index: k });
  };

  const closeViewer = useCallback(() => {
    const v = viewerRef.current;
    if (!v) return;
    const tl = gsap.timeline({ onComplete: () => setViewer(null) });
    tl.to(viewerBox.current, { opacity: 0, scale: 0.94, filter: blur(12), duration: 0.35, ease: "power2.in" }, 0)
      .to(v, { opacity: 0, duration: 0.4, ease: "power2.inOut" }, 0.05);
  }, []);

  const viewerOpen = viewer != null;
  useLayoutEffect(() => {
    if (!viewerOpen) return;
    const box = viewerBox.current!;
    const from = tileFrom.current;
    const r = box.getBoundingClientRect();
    const tl = gsap.timeline();
    tl.fromTo(viewerRef.current, { opacity: 0 }, { opacity: 1, duration: 0.45, ease: "power2.out" }, 0);
    if (from && !reduced()) {
      tl.fromTo(box, {
        x: from.left + from.width / 2 - (r.left + r.width / 2),
        y: from.top + from.height / 2 - (r.top + r.height / 2),
        scale: from.width / r.width,
        opacity: 1,
      }, { x: 0, y: 0, scale: 1, duration: 0.85, ease: "expo.out" }, 0);
    } else {
      tl.fromTo(box, { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0);
    }
    gsap.fromTo(viewerRef.current!.querySelectorAll(".wv-ui"), { opacity: 0, y: 12 }, {
      opacity: 1, y: 0, duration: 0.6, delay: 0.35, stagger: 0.05, ease: "power3.out",
    });
  }, [viewerOpen]);

  const go = useCallback((to: number) => {
    if (!viewer || to === viewer.index) return;
    const n = viewer.list.length;
    const next = (to + n) % n;
    const d = to > viewer.index ? 1 : -1;
    gsap.to(viewerBox.current, {
      opacity: 0, x: -40 * d, filter: blur(10), duration: 0.25, ease: "power2.in",
      onComplete: () => {
        setViewer({ ...viewer, index: next });
        requestAnimationFrame(() =>
          gsap.fromTo(viewerBox.current, { opacity: 0, x: 40 * d, filter: blur(10) }, {
            opacity: 1, x: 0, filter: blur(0), duration: 0.5, ease: "power3.out",
          }),
        );
      },
    });
  }, [viewer]);
  const step = useCallback((d: number) => viewer && go(viewer.index + d), [viewer, go]);

  /* ── Keyboard ── */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (viewer != null) closeViewer();
        else if (open != null) closeCategory();
      } else if (viewer != null && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
        step(e.key === "ArrowRight" ? 1 : -1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [viewer, open, closeViewer, closeCategory, step]);

  const playLoop = (el: HTMLElement, on: boolean) => {
    const v = el.querySelector("video");
    if (!v) return;
    if (on) void v.play().catch(() => {});
    else v.pause();
  };

  const item: Media | null = viewer ? viewer.list[viewer.index] : null;
  const contactHref = site.email ? `mailto:${site.email}` : "/#contact";

  return (
    <div className="work-page" ref={root} data-intro="wait">
      <div className="w-stage" ref={stage}>
        <header className="w-header">
          <BackHome className="w-logo" label={`${site.name}, home`}>
            <span className="w-logo-star" aria-hidden />
            <span>{workPage.back}</span>
          </BackHome>
          <BackHome className="w-home">Back home</BackHome>
        </header>

        <main className="w-main">
          <section className="w-hero" aria-labelledby="work-title">
            <h1 id="work-title">
              <span className="w-title-script script w-in">{workPage.titleScript}</span>
              <span className="w-title-bold w-in">{workPage.titleBold}</span>
            </h1>
            <p className="w-lead w-in">{workPage.lead}</p>
            <a className="w-cta w-in" href={contactHref}>
              {workPage.cta}
              <span className="w-cta-icon" aria-hidden>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/figma/f5-btn-arrow.svg" alt="" />
              </span>
            </a>
          </section>

          <div className="w-arc" aria-label="Work categories">
            <div className="w-tilt" ref={tilt}>
              <ul className="w-ring">
                {CATS.map((c, i) => (
                  <li key={c.slug} className="w-slot" style={{ "--i": i - (CATS.length - 1) / 2 } as React.CSSProperties}>
                    <button
                      ref={(el) => void (cards.current[i] = el)}
                      className="w-card"
                      onClick={() => openCategory(i)}
                      onPointerEnter={(e) => playLoop(e.currentTarget, true)}
                      onPointerLeave={(e) => playLoop(e.currentTarget, false)}
                      onFocus={(e) => playLoop(e.currentTarget, true)}
                      onBlur={(e) => playLoop(e.currentTarget, false)}
                      aria-label={`${c.title}: ${c.items.length ? `${c.items.length} projects` : "coming soon"}`}
                    >
                      <span className={`w-card-face v-${c.slug}`}>
                        <CardArt c={c} eager={i === 2} />
                        <span className="w-card-label">
                          <span className="w-card-n">{c.n}</span>
                          <span className="w-card-title">{c.title}</span>
                          <span className="w-card-count">{c.items.length ? `${c.items.length} projects` : "Soon"}</span>
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <ul className="w-pillars">
            {workPage.pillars.map((p) => (
              <li key={p.title} className="w-pillar">
                <h2>{p.title}</h2>
                <p>{p.text}</p>
              </li>
            ))}
          </ul>
        </main>
      </div>

      {/* ── Gallery ── */}
      <div
        className="wg"
        ref={gallery}
        hidden={!cat}
        role="dialog"
        aria-modal="true"
        aria-labelledby="wg-title"
      >
        <div className="wg-bg" />
        <div className="wg-cover" ref={cover} aria-hidden>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {cat && (cat.cover.image ? <img src={cat.cover.image} alt="" /> : <Placeholder />)}
        </div>
        <div className="wg-scroll" ref={scroller}>
          {cat && (
            <>
              <div className="wg-top">
                <button className="wg-back g-anim" onClick={() => closeCategory()}>
                  <span aria-hidden>←</span> All work
                </button>
                <span className="wg-count g-anim">{cat.n} / {String(CATS.length).padStart(2, "0")}</span>
              </div>
              <div className="wg-head">
                <h2 id="wg-title" className="g-anim">
                  {cat.title} <span className="script">{cat.script}</span>
                </h2>
                <p className="wg-blurb g-anim">{cat.blurb}</p>
              </div>

              {cat.items.length ? (
                <ul className={`wg-grid is-${cat.items[0].kind}s`}>
                  {cat.items.map((it, k) => (
                    <li key={it.title + k} className="g-anim">
                      <button
                        className="wg-tile"
                        onClick={(e) => openViewer(it, k, e.currentTarget.querySelector(".wg-media") as HTMLElement)}
                        onPointerEnter={(e) => playLoop(e.currentTarget, true)}
                        onPointerLeave={(e) => playLoop(e.currentTarget, false)}
                      >
                        <span className={`wg-media${it.kind === "video" && it.vertical ? " is-vertical" : ""}`}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={it.kind === "video" ? it.poster : tileImage(it).thumb}
                            srcSet={it.kind === "video" ? undefined : `${tileImage(it).thumb} 800w, ${tileImage(it).src} 1920w`}
                            sizes="(max-width: 767px) 100vw, 66vw"
                            alt=""
                            loading="lazy"
                          />
                          {it.kind === "video" && <video src={it.loop} muted loop playsInline preload="none" />}
                          {it.kind === "video" && (
                            <span className="wg-play" aria-hidden>
                              <svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg>
                            </span>
                          )}
                          {it.kind === "project" && it.images.length > 1 && (
                            <span className="wg-stack-count">
                              {it.images.length} {it.images.length === 1 ? "screen" : "screens"}
                              <span aria-hidden>→</span>
                            </span>
                          )}
                        </span>
                        <span className="wg-cap">
                          <span className="wg-cap-title">{it.title}</span>
                          <span className="wg-cap-meta">
                            {it.meta}
                            {it.kind === "video" && <> · {it.duration}</>}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <>
                <ul className="wg-grid is-videos" aria-label={`${cat.title} projects, coming soon`}>
                  {[0, 1, 2].map((k) => (
                    <li key={k} className="g-anim" aria-hidden>
                      <div className="wg-tile">
                        <span className="wg-media"><Placeholder /></span>
                        <span className="wg-cap">
                          <span className="wg-cap-title wg-skeleton" style={{ width: `${[42, 30, 36][k]}%` }} />
                          <span className="wg-cap-meta">{workPage.soon}</span>
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="wg-empty g-anim">
                  <p>{workPage.empty}</p>
                  <a className="w-cta" href={contactHref}>
                    {workPage.cta}
                    <span className="w-cta-icon" aria-hidden>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="/figma/f5-btn-arrow.svg" alt="" />
                    </span>
                  </a>
                </div>
                </>
              )}

              <nav className="wg-others g-anim" aria-label="Other categories">
                {CATS.map((c, k) => (
                  <button
                    key={c.slug}
                    className="wg-other"
                    aria-current={k === open ? "true" : undefined}
                    onClick={() => switchCategory(k)}
                  >
                    <span>{c.n}</span> {c.title}
                  </button>
                ))}
              </nav>
            </>
          )}
        </div>
      </div>

      {/* ── Viewer ── */}
      {item && (
        <div className={`wv${viewer!.group ? " is-group" : ""}`} ref={viewerRef} role="dialog" aria-modal="true" aria-label={viewer!.group ?? item.title}>
          <button className="wv-scrim" aria-label="Close" onClick={closeViewer} />
          <div className="wv-box" ref={viewerBox}>
            {item.kind === "video" ? (
              <video key={item.src} src={item.src} poster={item.poster} controls autoPlay playsInline />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={item.src} src={item.src} alt={item.title} />
            )}
          </div>
          <div className="wv-bar wv-ui">
            <div>
              <p className="wv-title">{viewer!.group ?? item.title}</p>
              <p className="wv-meta">
                {viewer!.group ? item.title : item.meta}
                {item.kind === "video" && <> · {item.duration}</>}
              </p>
            </div>
            {viewer!.group && viewer!.list.length > 1 && (
              <div className="wv-thumbs" role="tablist" aria-label={`${viewer!.group} screens`}>
                {viewer!.list.map((m, k) => (
                  <button
                    key={m.src}
                    role="tab"
                    aria-selected={k === viewer!.index}
                    aria-label={m.title}
                    onClick={() => go(k)}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={m.kind === "image" ? m.thumb : m.poster} alt="" />
                  </button>
                ))}
              </div>
            )}
            {viewer!.list.length > 1 && (
              <div className="wv-nav">
                <button onClick={() => step(-1)} aria-label="Previous">←</button>
                <span>{viewer!.index + 1} / {viewer!.list.length}</span>
                <button onClick={() => step(1)} aria-label="Next">→</button>
              </div>
            )}
          </div>
          <button className="wv-close wv-ui" onClick={closeViewer} aria-label="Close">×</button>
        </div>
      )}
    </div>
  );
}

/** Stand-in face for a category whose work isn't online yet. */
function Placeholder() {
  return (
    <span className="w-placeholder">
      <span className="w-placeholder-star" />
      <span className="w-placeholder-text">{workPage.soon}</span>
    </span>
  );
}

/** The image a tile shows: the item itself, or a project's first screen. */
function tileImage(it: ImageItem | Extract<WorkItem, { kind: "project" }>) {
  return it.kind === "project" ? it.images[0] : it;
}

/*
 * Each card on the arc is drawn as its craft: a camera viewfinder, a design
 * artboard, an editing timeline, an easing curve and a browser window.
 */
function CardArt({ c, eager }: { c: WorkCategory; eager: boolean }) {
  const media = c.cover.image ? (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="w-card-media" src={c.cover.image} alt="" loading="eager" fetchPriority={eager ? "high" : "auto"} decoding="async" />
      {c.cover.loop && <video className="w-card-media" src={c.cover.loop} muted loop playsInline preload="none" />}
    </>
  ) : (
    <Placeholder />
  );

  switch (c.slug) {
    case "cinematic":
      return (
        <>
          {media}
          <span className="ca-bars" aria-hidden />
          <span className="ca-vf" aria-hidden><i /><i /><i /><i /><b /></span>
          <span className="ca-hud ca-rec" aria-hidden><b />REC</span>
          <span className="ca-hud ca-tc" aria-hidden>00:01:54:12</span>
          <span className="ca-hud ca-lens" aria-hidden>35mm · f/1.8 · 24fps</span>
        </>
      );
    case "design":
      return (
        <>
          <span className="ca-grid" aria-hidden />
          <span className="ca-artboard">
            <span className="ca-artboard-head" aria-hidden>
              <span>Claro / Cover</span>
              <span className="ca-swatches"><i /><i /><i /><i /></span>
            </span>
            <span className="ca-frame">
              {media}
              <i aria-hidden /><i aria-hidden /><i aria-hidden /><i aria-hidden />
              <span className="ca-size" aria-hidden>1080 × 1350</span>
            </span>
          </span>
        </>
      );
    case "editing":
      return (
        <>
          <span className="ca-monitor">{media}</span>
          <span className="ca-timeline" aria-hidden>
            <span className="ca-track"><em>V2</em><i style={{ left: "18%", width: "22%" }} /><i style={{ left: "62%", width: "26%" }} /></span>
            <span className="ca-track"><em>V1</em><i style={{ left: "8%", width: "36%" }} /><i style={{ left: "46%", width: "18%" }} /><i style={{ left: "66%", width: "30%" }} /></span>
            <span className="ca-track is-audio"><em>A1</em><i style={{ left: "8%", width: "88%" }} /></span>
            <span className="ca-playhead" />
          </span>
        </>
      );
    case "motion-graphics":
      return (
        <>
          {media}
          <span className="ca-graph" aria-hidden>
            <span className="ca-graph-head"><span>Ease in-out</span><span>0.6s</span></span>
            <span className="ca-plot">
              <svg viewBox="0 0 100 60" preserveAspectRatio="none">
                <path className="ca-axis" d="M6 54H96M6 54V4" />
                <path className="ca-handle" d="M6 54L50 54M96 6L52 6" />
                <path className="ca-curve" pathLength={1} d="M6 54C50 54 52 6 96 6" />
              </svg>
              <i className="ca-key" style={{ left: "6%", top: "90%" }} />
              <i className="ca-key" style={{ left: "96%", top: "10%" }} />
              <i className="ca-knob" style={{ left: "50%", top: "90%" }} />
              <i className="ca-knob" style={{ left: "52%", top: "10%" }} />
            </span>
          </span>
        </>
      );
    case "ui-ux-web":
      return (
        <>
          <span className="ca-window">
            <span className="ca-chrome" aria-hidden>
              <i /><i /><i />
              <span className="ca-url">creanova.studio</span>
            </span>
            <span className="ca-screen">{media}</span>
          </span>
          <svg className="ca-cursor" viewBox="0 0 24 24" aria-hidden>
            <path d="M5 3l14 8-6.2 1.6L10 19z" />
          </svg>
        </>
      );
    default:
      return media;
  }
}
