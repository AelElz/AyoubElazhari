"use client";

import { useRef } from "react";
import { contactPrint } from "@/content/site";
import { gsap, useGSAP } from "@/lib/gsap";

const photo = "/images/contact-print.webp";

export function ContactPrint() {
  const root = useRef<HTMLElement>(null);
  const negative = useRef<HTMLImageElement>(null);

  useGSAP(() => {
    const section = root.current!;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(negative.current, { "--exposed": "-9%" }, {
        "--exposed": "100%",
        ease: "none",
        scrollTrigger: {
          trigger: section,
          start: "top 58%",
          end: "top top",
          scrub: true,
        },
      });
    });
    return () => media.revert();
  }, { scope: root });

  return (
    <section ref={root} id="contact-print" className="contact-print" aria-labelledby="contact-print-title">
      <div className="print-layout">
        <div className="print-text">
          <h2 className="print-title" id="contact-print-title">
            {contactPrint.title} <span className="script">{contactPrint.script}</span>
          </h2>
          <p className="print-note">{contactPrint.note}</p>
        </div>
        <figure className="print-sheet">
          <div className="print-image">
            <img src={photo} width="1920" height="1080" decoding="async" alt={contactPrint.alt} />
            <img ref={negative} className="print-negative" src={photo} width="1920" height="1080" decoding="async" alt="" />
          </div>
          <figcaption className="print-caption">
            {contactPrint.caption}
            <span className="print-tones" aria-hidden="true" />
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
