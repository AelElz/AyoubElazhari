"use client";

import { gsap, ScrollTrigger } from "@/lib/gsap";
import { scrollToTarget, store } from "@/lib/store";

/*
 * Header navigation: instead of scrolling through every section, the page
 * blurs out, jumps straight to the target with every scroll animation snapped
 * to its final frame, then blurs back in on the new section.
 */

let veil: HTMLDivElement | null = null;
let busy = false;

function getVeil() {
  if (!veil || !veil.isConnected) {
    veil = document.createElement("div");
    veil.className = "page-veil";
    veil.setAttribute("aria-hidden", "true");
    document.body.appendChild(veil);
  }
  return veil;
}

/** Finish every scrubbed ScrollTrigger animation at the current scroll position. */
export function settleScroll() {
  ScrollTrigger.update();
  ScrollTrigger.getAll().forEach((st) => {
    const tween = st.getTween(); // false when the trigger has no scrub catching up
    if (tween) tween.progress(1);
  });
  store.snap = 2; // the WebGL star takes its spin from the new position without easing through it
}

export function jumpToTarget(name: string) {
  if (busy) return;
  if (store.closePanel) {
    store.closePanel(() => jumpToTarget(name));
    return;
  }
  const lenis = store.lenis;
  const get = store.scrollTargets[name];
  const y = get ? get() : name === "top" ? 0 : null;
  if (y == null) return;
  const from = lenis ? lenis.scroll : window.scrollY;
  if (Math.abs(from - y) < 4) return;
  if (store.reducedMotion || !lenis) {
    scrollToTarget(name);
    return;
  }

  busy = true;
  const v = getVeil();
  gsap.killTweensOf(v);
  gsap
    .timeline({ onComplete: () => { busy = false; gsap.set(v, { visibility: "hidden" }); } })
    .set(v, { visibility: "visible" })
    // out: the current section melts into a soft blur
    .fromTo(v, { "--veil": 0 }, { "--veil": 1, duration: 0.45, ease: "power2.in" })
    .add(() => {
      lenis.scrollTo(y, { immediate: true, force: true });
      settleScroll();
    })
    // a beat for the new section to render sharp under the veil
    .to({}, { duration: 0.12 })
    // in: the new section comes into focus
    .to(v, { "--veil": 0, duration: 0.7, ease: "power3.out" });
}
