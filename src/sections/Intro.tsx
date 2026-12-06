"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { measureViewport, scrollToTarget, store, whenGLReady } from "@/lib/store";
import { pos, s } from "@/lib/style";
import { about, hero, services } from "@/content/site";
import { returnPending } from "@/lib/returnSpot";

/*
 * Section 1: one pinned stage that plays Figma Frames 1 → 2 → 3 → 6 → 7 on scroll.
 * DOM text sits on an artboard (1920×1080 Figma px scaled by --s); the star and
 * the video live in the WebGL layer and read their values from `store`.
 */

type StarKey = { x: number; y: number; size: number; rot: number };
type Keys = {
  hero: StarKey;
  about: StarKey;
  work: StarKey;
  panel: StarKey;
  center: StarKey;
  /** artboard rect of the last card once the track has scrolled to the end */
  lastCard: { x: number; y: number; w: number; h: number };
  /** track step per card in Figma px, and how many steps the track scrolls */
  step: number;
  steps: number;
};

const DESKTOP: Keys = {
  hero: { x: 1446, y: 407, size: 100, rot: 24.3 },
  about: { x: 322.3, y: 514.4, size: 473.4, rot: 15 },
  work: { x: 321.7, y: 504.7, size: 473.4, rot: 0 },
  panel: { x: 1818.7, y: 978.7, size: 423.7, rot: 14.35 },
  center: { x: 959.7, y: 624.7, size: 473.4, rot: 0 },
  lastCard: { x: 1187, y: 495, w: 489, h: 520 },
  step: 532,
  // to the last card fully in view (05 and 06 side by side, like 01 and 02 at the start)
  steps: services.length - 2,
};

// On phones the hero block is scaled 0.84 around (997, 540); the star follows it.
const MOBILE: Keys = {
  hero: { x: 1374, y: 428, size: 84, rot: 24.3 },
  about: { x: 960, y: -330, size: 420, rot: 15 },
  work: { x: 1400, y: -170, size: 220, rot: 0 },
  panel: { x: 1400, y: 1500, size: 300, rot: 14.35 },
  center: { x: 960, y: 540, size: 420, rot: 0 },
  lastCard: { x: 530, y: 120, w: 860, h: 1000 },
  step: 900,
  steps: services.length - 1,
};

/** The opening loader plays once per visit (not again after client-side navigation). */
let loaderPlayed = false;

const aboutWords = about.flatMap((seg, si) =>
  seg.t
    .split(/(\s+)/)
    .filter((w) => w.length)
    .map((w, wi) => ({ w, b: !!seg.b, k: `${si}-${wi}` })),
);

export function Intro() {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(services.length - 1);
  const service = services[active];
  const labels = useRef<() => number[]>(() => []);
  const keys = useRef<Keys>(DESKTOP);
  const panelTl = useRef<gsap.core.Timeline | null>(null);
  const opener = useRef<HTMLElement | null>(null);

  const { contextSafe } = useGSAP(
    () => {
      measureViewport();
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      store.reducedMotion = reduce;
      const q = gsap.utils.selector(root);
      const blur = (px: number) => (reduce ? "blur(0px)" : `blur(${px}px)`);
      const m = reduce ? 0 : 1;

      // Page-load entrance (Frame 1): the words materialise around the star.
      const addHeroText = (tl: gsap.core.Timeline, at: number) =>
        tl
          .from(q(".hero-line .hl"), {
            yPercent: 45 * m,
            opacity: 0,
            filter: blur(18),
            duration: 1.2,
            stagger: 0.07,
            ease: "expo.out",
          }, at)
          .from(q(".hero .rule-fill"), { scaleX: 0, duration: 1.1, stagger: 0.1, ease: "expo.inOut" }, at + 0.35)
          .from(q(".hero-pop"), {
            opacity: 0,
            scale: reduce ? 1 : 0.86,
            filter: blur(12),
            duration: 1,
            stagger: 0.08,
            ease: "expo.out",
          }, at + 0.5)
          .from(q(".hero-cta"), { scale: reduce ? 1 : 0.86, duration: 1, ease: "expo.out" }, at + 0.5)
          // fade the glass button itself: an ancestor's opacity would stop it sampling the video
          .from(q(".hero-cta .glass-btn"), { opacity: 0, duration: 0.8, ease: "power2.out" }, at + 0.5);

      const stage = root.current!;
      // no loader when coming back from a project page: the page jumps straight to where it was
      const withLoader = !loaderPlayed && !reduce && !returnPending();
      const intro = gsap.timeline({ paused: true });

      if (withLoader) {
        /*
         * Opening loader: a polished sterling-silver star turns in on black, the
         * name engraves beneath it, then the black lifts off a blurred video while
         * the star flips once, flies to its spot beside "ideas" and cools to white.
         */
        const word = document.querySelector<HTMLElement>(".loader-word");
        const wordChars = word ? Array.from(word.querySelectorAll<HTMLElement>(".ch")) : [];
        store.loading = true;
        store.lenis?.stop();
        stage.classList.add("is-loading");
        gsap.set(store.bg, { black: 1, blur: 0 });
        gsap.set(store.star, { loader: 1, chrome: 1, intro: 0, flip: -Math.PI * 1.5 });
        intro
          .to(store.star, { intro: 1, duration: 1.6, ease: "expo.out" }, 0)
          .to(store.star, { flip: 0, duration: 2.1, ease: "power3.out" }, 0)
          .fromTo(word, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, 0.15)
          .fromTo(wordChars, { opacity: 0, yPercent: 18, scale: 1.12, filter: "blur(14px)" }, {
            opacity: 1, yPercent: 0, scale: 1, filter: "blur(0px)",
            duration: 1.2, stagger: { each: 0.045, from: "center" }, ease: "expo.out",
          }, 0.2)
          // a slow light sweep across the metal while it holds
          .fromTo(wordChars, { backgroundPositionY: "0%" }, { backgroundPositionY: "100%", duration: 2, ease: "power1.inOut" }, 0.4)
          .to(word, { autoAlpha: 0, scale: 1.04, filter: "blur(12px)", duration: 0.7, ease: "power2.in" }, 2.1)
          .to(store.bg, { blur: 1, duration: 0.5, ease: "power1.out" }, 2.2)
          .to(store.bg, { black: 0, duration: 1.4, ease: "power2.inOut" }, 2.3)
          // the star flips once more as it travels, and cools from silver to white
          .to(store.star, { loader: 0, duration: 1.6, ease: "power3.inOut" }, 2.4)
          .to(store.star, { flip: Math.PI * 2, duration: 1.6, ease: "power3.inOut" }, 2.4)
          .to(store.star, { chrome: 0, duration: 1.1, ease: "power2.inOut" }, 3.0)
          .to(store.bg, { blur: 0, duration: 1.1, ease: "power2.out" }, 3.2)
          .call(() => {
            stage.classList.remove("is-loading");
          }, undefined, 3.1)
          .call(() => {
            gsap.set(store.star, { flip: 0 });
            store.loading = false;
            loaderPlayed = true;
            store.lenis?.start();
          }, undefined, 4.1);
        addHeroText(intro, 3.1);
      } else {
        stage.classList.remove("is-loading");
        gsap.set(store.bg, { black: 0 });
        gsap.set(store.star, { loader: 0, chrome: 0, flip: 0, intro: 0 });
        intro.to(store.star, { intro: 1, duration: reduce ? 0.3 : 1.6, ease: reduce ? "none" : "elastic.out(1, 0.55)" }, 0.35);
        addHeroText(intro, 0);
      }

      // Start only once the WebGL background is drawing and the script font is in,
      // so nothing swaps or flashes mid-entrance. Never wait longer than 2.5 s.
      let started = false;
      const start = () => {
        if (started) return;
        started = true;
        intro.play();
      };
      let gl = false;
      let fonts = false;
      const check = () => gl && fonts && requestAnimationFrame(start);
      whenGLReady(() => { gl = true; check(); });
      (document.fonts?.ready ?? Promise.resolve()).then(() => { fonts = true; check(); });
      const cap = window.setTimeout(start, 2500);

      const mm = gsap.matchMedia();
      mm.add({ mobile: "(max-width: 767px)", desktop: "(min-width: 768px)" }, (ctx) => {
        const K = ctx.conditions?.mobile ? MOBILE : DESKTOP;
        keys.current = K;
        const stage = root.current!;
        const cards = q(".card");
        const unfilter = () => gsap.set(cards, { filter: "none" });
        const work = q(".work-group")[0] as HTMLElement;
        work.inert = true;
        gsap.set(store.star, { ...K.hero });
        gsap.set(store.bg, { blur: 0, dim: 0, shift: 0, sheet: 0 });
        gsap.set(store.star, { morph: 0, light: 0, focus: 0 });

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          onUpdate(this: gsap.core.Timeline) {
            const time = this.time();
            stage.classList.toggle("hero-exited", time >= 1.15);
            const inactive = time < 3.9 || time >= 7.6 || !!panelTl.current;
            if (work.inert !== inactive) work.inert = inactive;
          },
          scrollTrigger: {
            trigger: stage,
            refreshPriority: 2,
            start: "top top",
            end: () => `+=${Math.round(window.innerHeight * 7.1)}`,
            pin: true,
            scrub: reduce ? true : 1,
            invalidateOnRefresh: true,
          },
        });

        // ── Frame 1 → 2: words leave, the star grows to the left and turns to glass, the name blurs in.
        tl.to(q(".hero-line"), {
          yPercent: -55 * m,
          opacity: 0,
          filter: blur(14),
          duration: 1,
          stagger: 0.05,
          ease: "power2.in",
        }, 0)
          .to(q(".hero .rule"), { scaleX: 0, transformOrigin: "right center", duration: 0.7, ease: "power2.in" }, 0)
          .to(q(".hero-out"), { opacity: 0, scale: reduce ? 1 : 0.9, filter: blur(10), duration: 0.8, stagger: 0.05, ease: "power2.in" }, 0.2)
          // Filtering an ancestor prevents the glass from sampling the video behind it.
          .to(q(".hero-cta .glass-btn"), { autoAlpha: 0, duration: 0.65, ease: "power2.in" }, 0.35)
          .to(store.star, { ...K.about, duration: 2, ease: "power3.inOut" }, 0.2)
          .to(store.star, { morph: 1, duration: 1.4, ease: "power1.inOut" }, 0.5)
          .to(store.bg, { blur: 1, duration: 1.5, ease: "power1.inOut" }, 0.3)
          .fromTo(q(".about-title .w"), { opacity: 0, y: 50 * m, filter: blur(20) }, {
            opacity: 1, y: 0, filter: blur(0), duration: 0.9, stagger: 0.12, ease: "power3.out",
          }, 1.3)
          .fromTo(q(".about-rule"), { scaleX: 0 }, { scaleX: 1, duration: 0.8, ease: "power3.inOut" }, 1.6)
          .fromTo(q(".about-copy .w"), { opacity: 0, filter: blur(10) }, {
            opacity: 1, filter: blur(0), duration: 0.5, stagger: { amount: 0.8 }, ease: "power2.out",
          }, 1.6)
          .addLabel("about", 2.5);

        // ── Frame 2 → 3: the name steps back, "What I work" and the cards come forward.
        tl.to(q(".about"), { opacity: 0, y: -40 * m, filter: blur(14), duration: 0.7, ease: "power2.in" }, 3)
          .to(store.star, { ...K.work, duration: 1.2, ease: "power2.inOut" }, 3)
          .fromTo(q(".work-title"), { opacity: 0, x: 80 * m, filter: blur(18) }, {
            opacity: 1, x: 0, filter: blur(0), duration: 0.9, ease: "power3.out",
          }, 3.4)
          .fromTo(cards, { opacity: 0, y: 140 * m, filter: blur(16) }, {
            opacity: 1, y: 0, filter: blur(0), duration: 0.9, stagger: 0.08, ease: "power3.out",
            // Safari can stop painting the text of a card left with a filter: drop it at rest
            onComplete: unfilter,
          }, 3.5)
          .fromTo(q(".round-btn"), { opacity: 0, scale: reduce ? 1 : 0.7 }, {
            opacity: 1, scale: 1, duration: 0.6, stagger: 0.1, ease: "back.out(2)",
          }, 3.9)
          .addLabel("work", 4.5);

        // Horizontal card track, one label per resting position.
        const trackStart = 4.6;
        const trackDur = 2.4;
        tl.to(q(".track"), { x: () => -K.step * K.steps * store.s, duration: trackDur, ease: "none" }, trackStart);
        for (let i = 0; i <= K.steps; i++) tl.addLabel(`card-${i}`, trackStart + (trackDur * i) / K.steps);

        // ── Frame 3 → 7: the cards step back, the white page rises, the star centres.
        // (The side panel is not on the scroll path: it opens only when a card is clicked.)
        tl.fromTo(cards, { opacity: 1, scale: 1, filter: blur(0) }, {
          opacity: 0, scale: reduce ? 1 : 0.94, filter: blur(12), duration: 0.6, stagger: 0.04, ease: "power2.in",
          immediateRender: false,
          onReverseComplete: unfilter,
        }, 7.2)
          .to(q(".work-title, .round-btn"), { opacity: 0, filter: blur(12), duration: 0.6, ease: "power2.in" }, 7.2)
          .to(store.star, { ...K.center, duration: 1.4, ease: "power3.inOut" }, 7.3)
          // Prepare the white portrait stage as the print covers the canvas.
          .to(store.bg, { sheet: 1, shift: 0.6, duration: 0.15 }, 8.75)
          .to(store.star, { light: 1, duration: 0.15 }, 8.75);

        store.scrollTargets.about = () => tl.scrollTrigger!.labelToScroll("about");
        store.scrollTargets.work = () => tl.scrollTrigger!.labelToScroll("work");
        labels.current = () => Array.from({ length: K.steps + 1 }, (_, i) => tl.scrollTrigger!.labelToScroll(`card-${i}`));

        stage.classList.add("ready");
        return () => {
          stage.classList.remove("hero-exited");
          // breakpoint change while the panel is open: drop it without animating
          if (panelTl.current) {
            panelTl.current.kill();
            panelTl.current = null;
            gsap.set(q(".panel, .journey-stage, .panel-scrim"), { visibility: "hidden" });
            gsap.set(q(".work-group"), { clearProps: "opacity,filter,scale" });
            (q(".work-group")[0] as HTMLElement | undefined)?.removeAttribute("inert");
            gsap.set(store.star, { focus: 0 });
            gsap.set(store.bg, { dim: 0 });
            store.closePanel = null;
            document.documentElement.classList.remove("panel-open");
            store.lenis?.start();
          }
        };
      });

      return () => {
        started = true; // a late ready signal must not replay a reverted timeline
        window.clearTimeout(cap);
        // leaving mid-loader (or React's dev double-mount): never strand the page
        // black or locked. The next mount plays the loader again from the start.
        if (store.loading) {
          store.loading = false;
          gsap.set(store.bg, { black: 0, blur: 0 });
          gsap.set(store.star, { loader: 0, chrome: 0, flip: 0, intro: 1 });
          stage.classList.remove("is-loading");
          gsap.set(".loader-word", { autoAlpha: 0 });
          store.lenis?.start();
        }
      };
    },
    { scope: root },
  );

  /** Prev / next arrows jump between card positions on the scroll track. */
  const stepTrack = contextSafe((dir: 1 | -1) => {
    const pts = labels.current();
    if (!pts.length) return;
    const y = store.lenis ? store.lenis.scroll : window.scrollY;
    let i = 0;
    pts.forEach((p, k) => {
      if (Math.abs(p - y) < Math.abs(pts[i] - y)) i = k;
    });
    const next = Math.min(pts.length - 1, Math.max(0, i + dir));
    if (next === i && Math.abs(pts[i] - y) < 4) return;
    store.lenis?.scrollTo(pts[next], { immediate: store.reducedMotion, duration: 1.1, easing: (t) => 1 - Math.pow(1 - t, 3) });
  });

  /**
   * Frame 6, on click only: the clicked card grows into the side panel (same spot it came from),
   * the rest of the work view steps back, scrolling pauses until the panel is closed.
   */
  const openPanel = contextSafe((i: number, btn: HTMLElement) => {
    if (panelTl.current || !root.current) return;
    const q = gsap.utils.selector(root);
    const card = btn.closest(".card") as HTMLElement;
    const panel = q(".panel")[0] as HTMLElement;
    const group = q(".work-group")[0] as HTMLElement;
    const reduce = store.reducedMotion;
    const m = reduce ? 0 : 1;
    const blur = (px: number) => (reduce ? "blur(0px)" : `blur(${px}px)`);
    const K = keys.current;

    setActive(i);
    opener.current = btn;
    store.lenis?.stop();
    store.star.to = { ...K.panel };

    // Clip the panel to the card's rect. If the card sits outside the panel's box
    // (cards further left), the panel starts shifted over it and slides home as it opens.
    const c = card.getBoundingClientRect();
    const p = panel.getBoundingClientRect();
    const dx = c.left < p.left ? c.left - p.left : c.right > p.right ? c.right - p.right : 0;
    const dy = c.top < p.top ? c.top - p.top : c.bottom > p.bottom ? c.bottom - p.bottom : 0;
    const L = p.left + dx;
    const T = p.top + dy;
    const f = (n: number) => `${Math.max(0, n).toFixed(2)}px`;
    const radius = parseFloat(getComputedStyle(card).borderTopLeftRadius) || 0;
    const fromClip = `inset(${f(c.top - T)} ${f(L + p.width - c.right)} ${f(T + p.height - c.bottom)} ${f(c.left - L)} round ${radius.toFixed(2)}px)`;
    const toClip = "inset(0px 0px 0px 0px round 0px)";

    gsap.set(q(".panel, .journey-stage, .panel-scrim"), { visibility: "visible" });
    group.setAttribute("inert", "");
    document.documentElement.classList.add("panel-open");

    const tl = gsap.timeline({ defaults: { ease: "power3.inOut" } });
    tl.fromTo(panel, { opacity: 0 }, { opacity: 1, duration: 0.22, ease: "power1.out" }, 0)
      .fromTo(panel, { x: dx, y: dy, clipPath: fromClip }, { x: 0, y: 0, clipPath: toClip, duration: reduce ? 0.3 : 0.95 }, 0)
      .to(group, { opacity: 0, scale: reduce ? 1 : 0.97, filter: blur(10), duration: 0.55, ease: "power2.out" }, 0.05)
      .to(store.bg, { dim: 0.35, duration: 0.9, ease: "power1.inOut" }, 0)
      .to(store.star, { focus: 1, duration: reduce ? 0.3 : 1.1 }, 0)
      .fromTo(q(".panel-anim"), { opacity: 0, y: 40 * m, filter: blur(16) }, {
        opacity: 1, y: 0, filter: blur(0), duration: 0.6, stagger: 0.06, ease: "power3.out",
      }, 0.35)
      .fromTo(q(".journey-stage"), { opacity: 0 }, { opacity: 1, duration: 0.6, ease: "power1.out" }, 0.2)
      .fromTo(q(".stage-anim"), { opacity: 0, y: 56 * m, filter: blur(18) }, {
        opacity: 1, y: 0, filter: blur(0), duration: 0.85, stagger: 0.08, ease: "power3.out",
      }, 0.35);
    panelTl.current = tl;
    store.closePanel = closePanel;
    (q(".panel-back")[0] as HTMLElement | undefined)?.focus({ preventScroll: true });
  });

  /** Back to the cards: the same path in reverse, then scrolling continues. Interruptible. */
  const closePanel = contextSafe((after?: () => void) => {
    const tl = panelTl.current;
    if (!tl || !root.current) {
      after?.();
      return;
    }
    const q = gsap.utils.selector(root);
    store.closePanel = null;
    document.documentElement.classList.remove("panel-open");
    tl.eventCallback("onReverseComplete", () => {
      gsap.set(q(".panel, .journey-stage, .panel-scrim"), { visibility: "hidden" });
      (q(".work-group")[0] as HTMLElement).removeAttribute("inert");
      panelTl.current = null;
      store.lenis?.start();
      opener.current?.focus({ preventScroll: true });
      after?.();
    });
    tl.timeScale(1.4).reverse();
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") store.closePanel?.();
      if (e.key !== "Tab" || !panelTl.current) return;
      const panel = root.current?.querySelector(".panel");
      const buttons = panel?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)");
      if (!buttons?.length) return;
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (!panel?.contains(document.activeElement) ||
          document.activeElement === (e.shiftKey ? first : last)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus({ preventScroll: true });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <section className="stage is-loading" id="intro" ref={root} aria-label="Introduction">
      <div className="artboard">
        {/* ── Frame 1: hero ── */}
        <div className="hero">
          <h1 className="sr-only">Some ideas deserve to become real.</h1>
          <div className="hero-desktop" aria-hidden>
            <div className="at fs line bold hero-line" style={pos({ x: 929, y: 179, fs: 58.763 }, { letterSpacing: "-0.06em" })}>
              <span className="hl">{hero.kicker}</span>
            </div>
            <span className="rule at" style={pos({ x: 910, y: 245 }, { width: s(100) })}><span className="rule-fill" /></span>
            <div className="at fs line script hero-line" style={pos({ x: 561, y: 237, fs: 272.845 }, { letterSpacing: "-0.06em" })}>
              <span className="hl">S</span>
            </div>
            <div className="at fs line bold hero-line" style={pos({ x: 739, y: 311, fs: 139.325 }, { letterSpacing: "-0.06em" })}>
              <span className="hl">ome ideas</span>
            </div>
            <span className="rule at" style={pos({ x: 1041, y: 462 }, { width: s(317) })}><span className="rule-fill" /></span>
            <div className="at fs line bold hero-line" style={pos({ x: 389, y: 441, fs: 139.325 }, { letterSpacing: "-0.06em" })}>
              <span className="hl">{"deserve  t     become"}</span>
            </div>
            <div className="at fs line script hero-line" style={pos({ x: 973, y: 348, fs: 272.845 }, { letterSpacing: "-0.06em" })}>
              <span className="hl">o</span>
            </div>
            <div className="at fs line script hero-line" style={pos({ x: 736, y: 562, fs: 272.845 }, { letterSpacing: "-0.06em" })}>
              <span className="hl">Real</span>
            </div>
            <span className="rule at" style={pos({ x: 744, y: 820 }, { width: s(444) })}><span className="rule-fill" /></span>
            <div className="at hero-out" style={pos({ x: 395, y: 685 })}>
              <div className="hero-pill hero-pop" />
            </div>
            <div className="at hero-out" style={pos({ x: 642, y: 630 })}>
              <div className="pill-star-box hero-pop">
                <div className="pill-star">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/figma/f1-star-pill.svg" alt="" />
                </div>
              </div>
            </div>
          </div>
          <div className="hero-mobile" aria-hidden>
            <div className="hero-line hero-mobile-kicker"><span className="hl">{hero.kicker}</span></div>
            <div className="hero-line"><span className="hl"><span className="script">S</span>{hero.mobileIdeas}</span></div>
            <div className="hero-line"><span className="hl">{hero.mobileDeserve}</span></div>
            <div className="hero-line hero-mobile-last"><span className="hl">{hero.mobileBecome} <span className="script">{hero.mobileReal}</span></span></div>
          </div>
          <div className="at hero-cta" style={pos({ x: 816, y: 896 })}>
            <button className="glass-btn" onClick={() => scrollToTarget("about")}>
              {hero.cta}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/figma/f1-arrow-btn.svg" alt="" />
            </button>
          </div>
        </div>

        {/* ── Frame 2: about ── */}
        <div className="about at" id="about" style={pos({ x: 652, y: 328, mx: 410, my: 40 })}>
          <div className="about-head">
            <h2 className="about-title">
              <span className="w">Ayoub</span> <span className="w">Elazhari</span>
            </h2>
            <span className="about-rule" aria-hidden />
          </div>
          <p className="about-copy">
            {aboutWords.map(({ w, b, k }) =>
              /^\s+$/.test(w) ? (
                " "
              ) : (
                <span key={k} className={b ? "w bold" : "w"}>
                  {w}
                </span>
              ),
            )}
          </p>
        </div>

        {/* ── Frame 3: what I work ── */}
        <div className="work-group" inert>
        <h2 className="work-title at" id="work" style={pos({ x: 648, y: 267.5, mx: 410, my: -250 })}>
          What I work
        </h2>
        <div className="track-window">
        <div className="track">
          {services.map((sv, i) => (
            <article className="card" key={sv.n} aria-label={`${sv.n} ${sv.title}`}>
              <div className="card-inner">
                <p className="card-num" aria-hidden>
                  {sv.n}
                </p>
                <h3 className="card-title">{sv.title}</h3>
                <p className="card-desc">{sv.desc}</p>
              </div>
              <button
                className="card-link card-inner"
                onClick={(e) => openPanel(i, e.currentTarget)}
                aria-haspopup="dialog"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/figma/f3-view-icon.svg" alt="" />
                Explore more
              </button>
            </article>
          ))}
        </div>
        </div>
        <button className="round-btn prev at" style={pos({ x: 85, y: 916, mx: 430, my: 1170 })} onClick={() => stepTrack(-1)} aria-label="Previous service">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/figma/f3-arrow-prev.svg" alt="" />
        </button>
        <button className="round-btn at" style={pos({ x: 464, y: 916, mx: 1340, my: 1170 })} onClick={() => stepTrack(1)} aria-label="Next service">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/figma/f3-arrow-next.svg" alt="" />
        </button>
        </div>
      </div>

      {/* ── Frame 6 (on click): "My journey" on the left + side panel ── */}
      <div className="panel-scrim" aria-hidden onClick={() => closePanel()} />
      {/* visual copy of the journey (desktop); screen readers get it inside the panel */}
      <div className="journey-stage" aria-hidden>
        <div key={service.n} className="stage-inner">
          <p className="stage-eyebrow stage-anim">
            <span>{service.n}</span>
            <span className="stage-rule" />
            <span>{service.title}</span>
          </p>
          <h3 className="stage-title stage-anim">
            My <span className="script">journey</span>
          </h3>
          <ol className="stage-steps">
            {service.journey.map((step, k) => (
              <li key={step.label} className="stage-step stage-anim">
                <span className="stage-n">{String(k + 1).padStart(2, "0")}</span>
                <span className="stage-copy">
                  <span className="stage-label">{step.label}</span>
                  <span className="stage-text">{step.text}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <aside className="panel" role="dialog" aria-modal="true" aria-label="Service details">
        <div className="panel-inner" data-lenis-prevent aria-live="polite">
          <p className="panel-num panel-anim" aria-hidden>
            <span key={service.n} className="swap-up">
              {service.n}
            </span>
          </p>
          <h3 className="panel-title panel-anim">
            <span key={service.n} className="swap-up">
              {service.title}
            </span>
          </h3>
          <p className="panel-desc panel-anim">
            <span key={service.n} className="swap-up">
              {service.desc}
            </span>
          </p>
          <div className="panel-journey panel-anim">
            <div key={service.n} className="swap-fade">
              {/* shown on mobile; on desktop the left stage shows it and this stays for screen readers */}
              <div className="panel-story">
                <p className="journey-head">My journey</p>
                <ol className="journey-steps">
                  {service.journey.map((step) => (
                    <li key={step.label} className="journey-step">
                      <span className="journey-label">{step.label}</span>
                      <span className="journey-text">{step.text}</span>
                    </li>
                  ))}
                </ol>
              </div>
              {(service.photos?.length || process.env.NODE_ENV !== "production") && (
                <div className="journey-photos">
                  {service.photos?.length
                    ? service.photos.map((ph) => (
                        <figure key={ph.src} className="journey-photo">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={ph.src} alt={ph.alt} loading="lazy" />
                          {ph.caption && <figcaption>{ph.caption}</figcaption>}
                        </figure>
                      ))
                    : [0, 1, 2].map((k) => (
                        <div key={k} className="journey-photo is-empty" aria-hidden>
                          Event photo
                        </div>
                      ))}
                </div>
              )}
            </div>
          </div>
          <div className="panel-foot panel-anim">
            <button className="panel-back" onClick={() => closePanel()}>
              <span className="panel-back-icon" aria-hidden>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/figma/f1-arrow-btn.svg" alt="" />
              </span>
              Back to cards
            </button>
            <button
              className="panel-go"
              onClick={() => setActive((a) => (a + 1) % services.length)}
              aria-label={`Next service: ${services[(active + 1) % services.length].title}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/figma/f6-arrow-big.svg" alt="" />
            </button>
          </div>
        </div>
      </aside>
    </section>
  );
}
