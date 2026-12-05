import type Lenis from "lenis";

/**
 * One mutable object shared by the DOM timelines (GSAP writes into it) and the
 * WebGL scene (reads it every frame). Plain values only: no React state, so
 * scrolling never triggers a React render.
 */
export const store = {
  lenis: null as Lenis | null,
  reducedMotion: false,
  mobile: false,
  /** viewport in CSS px */
  vw: 1920,
  vh: 1080,
  /** stage artboard: Figma px → CSS px is offX + x * s */
  s: 1,
  offX: 0,
  offY: 0,
  /** page unit for long sections: Figma px → CSS px is wx + x * w */
  w: 1,
  wx: 0,
  pointer: { x: 0, y: 0 },

  /** frames left in which scroll-driven smoothing should jump instead of ease (set by a page cut) */
  snap: 0,

  /** true while the opening loader plays: scrolling stays locked */
  loading: false,

  /** black: 1 = the loader's black screen over the video */
  bg: { blur: 0, dim: 0, shift: 0, sheet: 0, black: 0 },

  /** The hero star, in artboard coordinates. */
  star: {
    x: 1446,
    y: 407,
    size: 100,
    rot: 24.3,
    /** 0 solid white → 1 frosted glass */
    morph: 0,
    /** 0 on dark video → 1 on white page */
    light: 0,
    /** load-in pop 0 → 1 */
    intro: 0,
    /** opening loader: 1 = big at the centre of the screen, 0 = at its hero spot */
    loader: 0,
    /** 0 white star → 1 polished sterling-silver star (the loader look) */
    chrome: 0,
    /** extra turn around the vertical axis in radians (the loader's coin flip) */
    flip: 0,
    /** current scroll spin in degrees (written by the WebGL star) */
    spin: 0,
    /** 0 → follows the scroll timeline, 1 → sits at `to` (the open service panel) */
    focus: 0,
    to: { x: 1818.7, y: 978.7, size: 423.7, rot: 14.35 },
  },

  portrait: {
    el: null as HTMLElement | null,
    /** section top in viewport CSS px (updated every frame) */
    top: 99999,
    height: 0,
    reveal: 0,
    orbit: 0,
    settle: 0,
    migrate: [0, 0, 0, 0],
    stars: [] as number[],
    ground: 0,
  },

  scrollTargets: {} as Record<string, () => number>,
  /** set while the service panel is open: closes it, then runs `after` */
  closePanel: null as null | ((after?: () => void) => void),
};

/** On phones the portrait scene sits this many Figma px lower so the headline never covers the face. */
export const MOBILE_DROP = 140;

export function measureViewport() {
  const vw = window.innerWidth;
  const vh = document.documentElement.clientHeight || window.innerHeight;
  const mobile = vw < 768;
  store.vw = vw;
  store.vh = vh;
  store.mobile = mobile;
  // Match the desktop canvas limits and mobile units in globals.css.
  const desktopWidth = Math.min(vw * 0.9, 1600);
  store.s = mobile
    ? Math.min(vw / 1180, vh / 1080)
    : Math.min(desktopWidth / 1920, (vh * 0.88) / 1080);
  store.offX = (vw - 1920 * store.s) / 2;
  store.offY = (vh - 1080 * store.s) / 2;
  store.w = mobile ? vw / 1100 : Math.min(desktopWidth, vh * 1.9) / 1920;
  store.wx = (vw - 1920 * store.w) / 2;
}

/** Artboard (Figma) point → viewport CSS px. */
export function artToScreen(x: number, y: number) {
  return { x: store.offX + x * store.s, y: store.offY + y * store.s };
}

/** Radius of the photo reveal mask in CSS px for a reveal value 0..1. */
export function revealRadius(reveal: number) {
  const { x, y } = artToScreen(store.star.x, store.star.y);
  const r0 = store.star.size * store.s * 0.485;
  const far = Math.max(
    Math.hypot(x, y),
    Math.hypot(store.vw - x, y),
    Math.hypot(x, store.vh - y),
    Math.hypot(store.vw - x, store.vh - y),
  );
  const r1 = (far / 0.382) * 1.08;
  const e = reveal < 0.5 ? 4 * reveal ** 3 : 1 - Math.pow(-2 * reveal + 2, 3) / 2;
  return r0 + (r1 - r0) * e;
}

export function scrollToTarget(name: string) {
  if (store.closePanel) {
    store.closePanel(() => scrollToTarget(name));
    return;
  }
  const get = store.scrollTargets[name];
  const lenis = store.lenis;
  const y = get ? get() : name === "top" ? 0 : null;
  if (y == null) return;
  if (lenis) lenis.scrollTo(y, { immediate: store.reducedMotion, duration: 1.8, easing: (t) => 1 - Math.pow(1 - t, 4) });
  else window.scrollTo({ top: y, behavior: store.reducedMotion ? "auto" : "smooth" });
}

/*
 * Set once the WebGL scene has drawn its first real frame (poster texture
 * loaded). The hero entrance waits for it so text, star and background
 * arrive together instead of the canvas flashing in mid-animation.
 */
let glReady = false;
const glWaiters: (() => void)[] = [];
export function markGLReady() {
  if (glReady) return;
  glReady = true;
  const root = document.documentElement;
  root.classList.add("gl-ready");
  // the canvas fades in over the CSS poster; drop the poster once it is covered
  window.setTimeout(() => root.classList.add("gl-shown"), 700);
  glWaiters.splice(0).forEach((f) => f());
}
export function whenGLReady(f: () => void) {
  if (glReady) f();
  else glWaiters.push(f);
}
