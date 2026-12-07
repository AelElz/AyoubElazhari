"use client";

import { useEffect } from "react";
import { ScrollTrigger } from "@/lib/gsap";
import { settleScroll } from "@/lib/pageCut";
import { revealPage } from "@/lib/pageBlur";
import { doneReturn, peekSpot } from "@/lib/returnSpot";
import { store } from "@/lib/store";
import { Header } from "@/components/Header";
import { SmoothScroll } from "@/components/SmoothScroll";
import { WebGL } from "@/components/WebGL";
import { Intro } from "@/sections/Intro";
import { ContactPrint } from "@/sections/ContactPrint";
import { Portrait } from "@/sections/Portrait";
import { Footer } from "@/sections/Footer";

/** The full desktop experience (wide screens only, see DesktopOnly). */
export default function DesktopHome() {
  // Back from a project page: jump to the spot the visitor left from, every scroll animation settled there.
  useEffect(() => {
    const spot = peekSpot();
    if (!spot) {
      revealPage(); // came in through the blur cut: come into focus
      return;
    }
    let raf = 0;
    let tries = 0;
    const go = () => {
      const lenis = store.lenis;
      const projects = store.scrollTargets.projects;
      if (!lenis || !projects) {
        if (tries++ < 90) raf = requestAnimationFrame(go);
        return;
      }
      ScrollTrigger.refresh();
      const same = spot.w === window.innerWidth && spot.h === window.innerHeight;
      lenis.scrollTo(same ? spot.y : projects(), { immediate: true, force: true });
      settleScroll();
      doneReturn();
      revealPage(); // back in place under the blur: come into focus
    };
    raf = requestAnimationFrame(go);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <>
      <SmoothScroll />
      <WebGL />
      <Header />
      <main>
        <Intro />
        <ContactPrint />
        <Portrait />
        <Footer />
      </main>
    </>
  );
}
