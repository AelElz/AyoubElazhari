"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { measureViewport, store } from "@/lib/store";

/** Lenis smooth scrolling driven by the GSAP ticker, so scroll, timelines and WebGL share one frame. */
export function SmoothScroll() {
  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    store.reducedMotion = reduce;
    measureViewport();

    const lenis = new Lenis({
      autoRaf: false,
      lerp: reduce ? 1 : 0.085,
      smoothWheel: !reduce,
      wheelMultiplier: 0.9,
      touchMultiplier: 1.2,
    });
    store.lenis = lenis;
    if (store.loading) lenis.stop();
    lenis.on("scroll", ScrollTrigger.update);

    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf, false, true);
    gsap.ticker.lagSmoothing(0);

    const onResize = () => measureViewport();
    const onPointer = (e: PointerEvent) => {
      store.pointer.x = (e.clientX / store.vw) * 2 - 1;
      store.pointer.y = (e.clientY / store.vh) * 2 - 1;
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onPointer, { passive: true });
    ScrollTrigger.addEventListener("refreshInit", measureViewport);

    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointer);
      ScrollTrigger.removeEventListener("refreshInit", measureViewport);
      gsap.ticker.remove(raf);
      lenis.destroy();
      store.lenis = null;
    };
  }, []);

  return null;
}
