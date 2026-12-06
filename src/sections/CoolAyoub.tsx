"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { cool, music, services, site } from "@/content/site";
import Lenis from "lenis";
import { BackHome } from "@/components/BackHome";
import { gsap } from "@/lib/gsap";

/*
 * "The cool Ayoub" (/the-cool-ayoub): the dark page behind the footer link.
 * A note to the visitor who read all the way down, what Ayoub can do (the six
 * services and their journeys), his music journey, then how to reach him.
 */
const CoolStars = dynamic(() => import("@/three/CoolStars"), { ssr: false });

/** A star spot: the chrome star (three/CoolStars.tsx) is drawn here; the flat star is the fallback without WebGL. */
function Star({ className, float }: { className: string; float?: boolean }) {
  return (
    <span className={`c-star ${className}`} data-star data-float={float ? "" : undefined} aria-hidden>
      <i />
    </span>
  );
}

export function CoolAyoub() {
  const root = useRef<HTMLElement>(null);
  const [page, setPage] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    el.classList.add("c-js");
    setPage(el);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    el.querySelectorAll("[data-reveal], [data-star]").forEach((n) => io.observe(n));

    // Lenis smooth scrolling, as on the home page, driven by the GSAP ticker before the stars draw
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lenis = new Lenis({
      autoRaf: false,
      lerp: reduce ? 1 : 0.085,
      smoothWheel: !reduce,
      wheelMultiplier: 0.9,
      touchMultiplier: 1.2,
    });
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf, false, true);

    return () => {
      io.disconnect();
      gsap.ticker.remove(raf);
      lenis.destroy();
    };
  }, []);

  const mail = site.email ? `mailto:${site.email}` : site.socials[0]?.href;

  return (
    <main className="c-page" ref={root}>
      {page ? <CoolStars root={page} /> : null}
      <header className="c-header">
        <BackHome className="c-logo" label={`${site.name}, home`}>
          <span className="c-logo-star" aria-hidden />
          {site.shortName}
        </BackHome>
        <BackHome className="c-pill">Back home</BackHome>
      </header>

      <section className="c-hero">
        <Star className="c-star-hero" />
        <h1 className="c-title" data-reveal>
          {cool.title} <span className="script">{cool.script}</span>
        </h1>
        <div className="c-message">
          {cool.message.map((line, i) => (
            <p key={i} data-reveal style={{ transitionDelay: `${0.15 + i * 0.12}s` }}>
              {line}
            </p>
          ))}
        </div>
      </section>

      <section className="c-capable" aria-labelledby="c-capable-title">
        <Star className="c-star-capable" />
        <h2 className="c-capable-title" id="c-capable-title" data-reveal>
          {cool.capable}
        </h2>
        <ol className="c-list">
          {services.map((s) => (
            <li className="c-item" key={s.n} data-reveal>
              <span className="c-n" aria-hidden>
                {s.n}
              </span>
              <div className="c-head">
                <h3>{s.title}</h3>
                <p>{s.desc}</p>
              </div>
              <ul className="c-steps">
                {s.journey.map((step) => (
                  <li key={step.label}>
                    <b>{step.label}</b>
                    <span>{step.text}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </section>

      <section className="c-music" aria-labelledby="c-music-title">
        <Star className="c-star-music" />
        <h2 className="c-capable-title" id="c-music-title" data-reveal>
          {music.title} <span className="script">{music.script}</span>
        </h2>
        <ol className="c-list">
          {music.chapters.map((ch) => (
            <li className="c-chapter" key={ch.n}>
              <div className="c-item c-item-music" data-reveal>
                <span className="c-n" aria-hidden>
                  {ch.n}
                </span>
                <div className="c-head">
                  <h3>{ch.title}</h3>
                  {ch.text.map((parts, k) => (
                    <p key={k}>
                      {parts.map((part, i) =>
                        typeof part === "string" ? (
                          part
                        ) : (
                          <a key={i} className="c-ref" href={part.href} target="_blank" rel="noreferrer">
                            {part.b}
                            <span aria-hidden> ↗</span>
                          </a>
                        ),
                      )}
                    </p>
                  ))}
                </div>
                {ch.links ? (
                  <ul className="c-steps" aria-label={ch.links.title}>
                    {ch.links.items.map((l) => (
                      <li key={l.href}>
                        <a className="c-ep" href={l.href} target="_blank" rel="noreferrer">
                          {l.label} <span aria-hidden>↗</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <span aria-hidden />
                )}
              </div>
              <div className="c-gallery" data-count={ch.photos.length}>
                {ch.photos.map((p) => (
                  <figure className="c-photo" key={p.src} data-reveal style={{ aspectRatio: `${p.w} / ${p.h}` }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.src} alt={p.alt} width={p.w} height={p.h} loading="lazy" decoding="async" />
                  </figure>
                ))}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="c-contact">
        <Star className="c-star-contact" />
        <div data-reveal>
        <p className="c-lead">
          Some ideas deserve to become <span className="script">real</span>. Let’s build yours.
        </p>
        {mail ? (
          <a className="ghost-btn c-cta" href={mail}>
            {cool.cta}
          </a>
        ) : null}
        <ul className="c-links" aria-label="Contact">
          {site.email ? (
            <li>
              <span>Email</span>
              <a href={`mailto:${site.email}`}>{site.email}</a>
            </li>
          ) : null}
          {site.socials.map((s) => (
            <li key={s.href}>
              <span>{s.label}</span>
              <a href={s.href} target="_blank" rel="noreferrer">
                {s.handle} <span aria-hidden>↗</span>
              </a>
            </li>
          ))}
        </ul>
        </div>
      </section>

      <p className="c-wordmark" aria-label={site.name}>
        <Star className="c-star-word" />
        <span aria-hidden>{site.shortName}</span>
        <Star className="c-star-word" />
      </p>

      <footer className="c-end">
        <BackHome className="c-pill">← {site.shortName}</BackHome>
      </footer>

      <div className="c-finale" aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="c-me" src="/images/cool/me-glow.webp" alt="" width={2000} height={1105} loading="lazy" decoding="async" />
        <Star className="c-float c-float-1" float />
        <Star className="c-float c-float-2" float />
        <Star className="c-float c-float-3" float />
        <Star className="c-float c-float-4" float />
        <Star className="c-float c-float-5" float />
      </div>
    </main>
  );
}
