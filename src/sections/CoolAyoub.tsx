"use client";

import { useEffect, useRef } from "react";
import { cool, services, site } from "@/content/site";
import { BackHome } from "@/components/BackHome";

/*
 * "The cool Ayoub" (/the-cool-ayoub): the dark page behind the footer link.
 * A note to the visitor who read all the way down, what Ayoub can do (the six
 * services and their journeys), then how to reach him.
 */
export function CoolAyoub() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    el.classList.add("c-js");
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
    el.querySelectorAll("[data-reveal]").forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);

  const mail = site.email ? `mailto:${site.email}` : site.socials[0]?.href;

  return (
    <main className="c-page" ref={root}>
      <header className="c-header">
        <BackHome className="c-logo" label={`${site.name}, home`}>
          <span className="c-logo-star" aria-hidden />
          {site.shortName}
        </BackHome>
        <BackHome className="c-pill">Back home</BackHome>
      </header>

      <section className="c-hero">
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

      <section className="c-contact" data-reveal>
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
      </section>

      <footer className="c-end">
        <BackHome className="c-pill">← {site.shortName}</BackHome>
      </footer>
    </main>
  );
}
