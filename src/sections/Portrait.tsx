"use client";

import { useRef } from "react";
import Link from "next/link";
import { VeilLink } from "@/components/VeilLink";
import { gsap, useGSAP } from "@/lib/gsap";
import { MOBILE_DROP, store } from "@/lib/store";
import { pos } from "@/lib/style";
import { portrait, portraitLinks } from "@/content/site";

/*
 * Section 2: Figma Frames 4 → 5. The photo, the 3D cards and the glass stars
 * are drawn in WebGL (src/three/PortraitWorld.tsx) at the same Figma
 * coordinates as this section; this file holds the DOM text and drives the
 * shared values in `store.portrait` from the scroll position.
 */

/** Where each travelling card lands on the page (Figma Frame 5 y). Index = store.portrait.migrate index. */
const LANDINGS = [1500, 1862, 2322, 2920];
/** Glass stars further down the page (index 0 pops with the settle). */
const STAR_Y = [830, 1210, 1257, 1810, 2924, 3310];
const GROUND_Y = 3960;

export function Portrait() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const section = root.current!;
      const P = store.portrait;
      P.el = section;
      P.reveal = 0;
      P.orbit = 0;
      P.settle = 0;
      P.migrate = LANDINGS.map(() => 0);
      P.stars = STAR_Y.map(() => 0);
      P.ground = 0;

      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const blur = (px: number) => (reduce ? "blur(0px)" : `blur(${px}px)`);
      const m = reduce ? 0 : 1;
      const q = gsap.utils.selector(section);

      // Pinned: the star opens onto the photo, the cards circle in, then the scene settles into Frame 5.
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: section,
          refreshPriority: 1,
          start: "top top",
          end: () => `+=${Math.round(window.innerHeight * 3.4)}`,
          pin: true,
          scrub: reduce ? true : 1,
          invalidateOnRefresh: true,
        },
      });
      tl.to(P, { reveal: 1, duration: 1.3 }, 0)
        .to(P, { orbit: 1, duration: 1.7 }, 0.85)
        .addLabel("ring", 2.55)
        .to(P, { settle: 1, duration: 1.3 }, 2.6)
        .fromTo(q(".p-title"), { opacity: 0, y: 40 * m, filter: blur(18) }, {
          opacity: 1, y: 0, filter: blur(0), duration: 0.6, ease: "power3.out",
        }, 2.95)
        .fromTo(q(".p-script"), { opacity: 0, y: 30 * m, filter: blur(14) }, {
          opacity: 1, y: 0, filter: blur(0), duration: 0.6, ease: "power3.out",
        }, 3.1)
        .addLabel("projects", 3.9)
        .to({}, { duration: 0.3 }, "projects");

      // "More projects" sits on the chest, below the ring. It comes out of a blur as it
      // scrolls into view (after the pin on desktop; on phones the chest is already on
      // screen during the pin, so it joins the end of the pinned timeline instead).
      const more = q(".p-more")[0] as HTMLElement | undefined;
      if (more) {
        const from = { opacity: 0, y: 70 * m, scale: reduce ? 1 : 0.92, filter: blur(24), pointerEvents: "none" };
        const to = { opacity: 1, y: 0, scale: 1, filter: blur(0), pointerEvents: "auto" };
        if (window.matchMedia("(max-width: 767px)").matches) {
          tl.fromTo(more, from, { ...to, duration: 0.6, ease: "power2.out" }, 3.3);
        } else {
          gsap.fromTo(more, from, {
            ...to,
            ease: "power2.out",
            scrollTrigger: {
              trigger: more,
              pinnedContainer: section,
              start: "top 98%",
              end: "top 72%",
              scrub: reduce ? true : 0.8,
              invalidateOnRefresh: true,
            },
          });
        }
      }

      store.scrollTargets.portrait = () => tl.scrollTrigger!.labelToScroll("ring");
      store.scrollTargets.projects = () => tl.scrollTrigger!.labelToScroll("projects");

      // After the pin: cards leave the ring and land beside the body as their spot scrolls in.
      // Each range is measured from the end of the pin, so on tall screens (where a landing spot
      // is already visible when the pin ends) the card still travels after the ring has settled.
      const pinEnd = () => tl.scrollTrigger!.end;
      const vh = () => window.innerHeight;
      const range = (yPx: number, from: number, to: number, minLen: number, delay = 0) => {
        const y = () => (yPx + (store.mobile ? MOBILE_DROP : 0)) * store.w;
        const start = () => pinEnd() + Math.max(0, y() - from * vh()) + delay * vh();
        const end = () => Math.max(pinEnd() + y() - to * vh(), start() + minLen * vh());
        return { start, end };
      };
      const drive = (set: (v: number) => void, r: { start: () => number; end: () => number }, scrub: number) => {
        const o = { v: 0 };
        gsap.to(o, {
          v: 1,
          ease: "none",
          onUpdate: () => set(o.v),
          scrollTrigger: { trigger: section, start: r.start, end: r.end, scrub: reduce ? true : scrub },
        });
      };
      LANDINGS.forEach((y, i) => drive((v) => (P.migrate[i] = v), range(y - 150, 1, 0.55, 0.45, i * 0.06), 1.2));
      STAR_Y.forEach((y, i) => {
        if (i > 2) drive((v) => (P.stars[i] = v), range(y - 180, 0.95, 0.6, 0.3), 0.8);
      });
      drive((v) => (P.ground = v), range(GROUND_Y, 1, 0.72, 0.3), 1);

      return () => {
        P.el = null;
        delete store.scrollTargets.projects;
      };
    },
    { scope: root },
  );

  return (
    <section className="portrait" id="portrait" ref={root} aria-labelledby="portrait-title">
      <div className="p-head pw" style={pos({ x: 0, y: 118, my: 135 })}>
        <h2 className="p-title pfs" id="portrait-title" style={pos({ fs: 124, mfs: 112 })}>
          {portrait.title}
        </h2>
        <p className="p-script script pfs" style={pos({ fs: 128, mfs: 114 })}>
          {portrait.script}
        </p>
      </div>

      {/* on the chest, below the ring of cards; blurs in on scroll */}
      <Link className="p-more" href="/work">
        {portrait.more}
        <span className="p-more-icon" aria-hidden>↗</span>
      </Link>

      {portraitLinks.map(({ slug, service }) => (
        <VeilLink key={slug} className="portrait-card-link" hidden href={`/work/${slug}`}
          aria-label={service.title} title={service.title} />
      ))}
    </section>
  );
}
