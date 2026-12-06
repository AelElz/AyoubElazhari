"use client";

import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { jumpToTarget } from "@/lib/pageCut";
import { store } from "@/lib/store";
import Link from "next/link";
import { cool, nav, site } from "@/content/site";

/** Section 3: dark glass footer that sits over the feet of the portrait. */
export function Footer() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      const q = gsap.utils.selector(el);
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      store.scrollTargets.contact = () => ScrollTrigger.maxScroll(window);

      const corner = document.getElementById("corner-tags");
      ScrollTrigger.create({
        trigger: el,
        start: "top 92%",
        onEnter: () => corner?.classList.add("is-hidden"),
        onLeaveBack: () => corner?.classList.remove("is-hidden"),
      });

      const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 80%", toggleActions: "play none none reverse" } });
      tl.from(q(".f-in"), {
        opacity: 0,
        y: reduce ? 0 : 40,
        filter: reduce ? "blur(0px)" : "blur(14px)",
        duration: 1,
        stagger: 0.08,
        ease: "expo.out",
      }).from(
        q(".wordmark .ch"),
        { yPercent: reduce ? 0 : 105, opacity: reduce ? 0 : 1, duration: 1.1, stagger: 0.025, ease: "expo.out" },
        0.15,
      );

      if (!reduce) {
        gsap.fromTo(
          q(".wordmark-star"),
          { rotate: -144 },
          { rotate: 72, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom bottom", scrub: 1 } },
        );
      }
    },
    { scope: root },
  );

  const year = 2026;
  const social = site.socials[0];
  const cta = site.email ? (
    <a className="ghost-btn" href={`mailto:${site.email}`}>
      Let’s work together
    </a>
  ) : social ? (
    <a className="ghost-btn" href={social.href} target="_blank" rel="noreferrer">
      Let’s work together
    </a>
  ) : null;

  return (
    <footer className="footer" id="contact" ref={root}>
      <div className="footer-top">
        <p className="footer-lead f-in">
          Some ideas deserve to become <span className="script">real</span>. Let’s build yours.
        </p>
        <div className="footer-actions f-in">
          {cta}
          <button className="ghost-btn" onClick={() => jumpToTarget("top")}>
            Back to top
          </button>
        </div>
      </div>

      <ul className="footer-contact f-in" aria-label="Contact">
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

      <p className="wordmark" aria-label={site.name}>
        <span className="wordmark-star" aria-hidden />
        <span className="wordmark-text" aria-hidden>
          {site.shortName.split("").map((c, i) => (
            <span key={i} className="ch">
              {c === " " ? " " : c}
            </span>
          ))}
        </span>
        <span className="wordmark-star" aria-hidden />
      </p>

      <div className="footer-bottom f-in">
        <span>
          © {year} {site.name} · {site.role} · {site.location}
        </span>
        <nav aria-label="Footer">
          {nav
            .filter((n) => n.target !== "contact" && n.target !== "projects")
            .map((n) => (
              <button key={n.target} onClick={() => jumpToTarget(n.target)}>
                {n.label}
              </button>
            ))}
          <Link href={cool.href}>{cool.label}</Link>
        </nav>
      </div>
    </footer>
  );
}
