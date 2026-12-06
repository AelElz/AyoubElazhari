"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { site } from "@/content/site";
import type { Segment, Story as StoryData, StoryPhoto } from "@/content/stories";
import { BackHome } from "@/components/BackHome";

/*
 * A project story: split hero (cover photo, title, intro), numbered chapters
 * with photos between them, then the film. Blocks blur in as they scroll into
 * view, like the rest of the site.
 */

function Text({ parts }: { parts: Segment[] }) {
  return (
    <p>
      {parts.map((part, i) =>
        typeof part === "string" ? (
          part
        ) : part.href.startsWith("/") ? (
          <Link key={i} className="s-ref" href={part.href}>
            {part.b}
          </Link>
        ) : (
          <a key={i} className="s-ref" href={part.href} target="_blank" rel="noreferrer">
            {part.b}
            <span aria-hidden> ↗</span>
          </a>
        ),
      )}
    </p>
  );
}

function Photo({ photo, className }: { photo: StoryPhoto; className?: string }) {
  return (
    <figure className={`s-photo ${className ?? ""}`} data-reveal style={{ aspectRatio: `${photo.w} / ${photo.h}` }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photo.src} alt={photo.alt} width={photo.w} height={photo.h} loading="lazy" decoding="async" />
    </figure>
  );
}

export function Story({ story }: { story: StoryData }) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    el.classList.add("s-js");
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    el.querySelectorAll("[data-reveal]").forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);

  return (
    <main className="work-page s-page" ref={root}>
      <header className="w-header s-header">
        <BackHome className="w-logo" label={`${site.name}, home`}>
          <span className="w-logo-star" aria-hidden />
          {site.shortName}
        </BackHome>
        <BackHome className="w-home">Back home</BackHome>
      </header>

      <section className="s-hero">
        <Photo photo={story.cover} className="s-cover" />
        <div className="s-hero-copy">
          <p className="s-kicker" data-reveal>
            Story {story.number} — {story.meta}
          </p>
          <h1 className="s-title" data-reveal>
            {story.title} <span className="script">{story.script}</span>
          </h1>
          <p className="s-intro" data-reveal>{story.intro}</p>
          <p className="s-tags" data-reveal>{story.tags}</p>
        </div>
      </section>

      {story.chapters.map((ch, i) => (
        <section className="s-chapter" key={ch.title} aria-labelledby={`s-ch-${i}`}>
          <div className="s-chapter-row">
            <div className="s-chapter-copy" data-reveal>
              <h2 id={`s-ch-${i}`}>{ch.title}</h2>
              {ch.text.map((parts, k) => (
                <Text key={k} parts={parts} />
              ))}
            </div>
            <p className="s-num" aria-hidden data-reveal>
              /{i + 1}
            </p>
          </div>
          {ch.photos?.length ? (
            <div className="s-gallery" data-count={ch.photos.length}>
              {ch.photos.map((p) => (
                <Photo key={p.src} photo={p} />
              ))}
            </div>
          ) : null}
        </section>
      ))}

      {story.films.map((film, k) => (
        <section className="s-film" key={film.href + film.title} aria-label={film.title}>
          <div className="s-film-copy" data-reveal>
            {k === 0 ? (
              <h2>
                The <span className="script">{story.films.length > 1 ? "films" : "film"}</span>
              </h2>
            ) : null}
            <p className="s-film-meta">
              {film.title}, {film.meta}
            </p>
            <Link className="w-cta" href={film.href}>
              {film.cta}
              <span className="w-cta-icon" aria-hidden>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/figma/f5-btn-arrow.svg" alt="" />
              </span>
            </Link>
          </div>
          <Link className="s-film-poster" href={film.href} aria-label={film.cta} data-reveal>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={film.poster} alt="" loading="lazy" decoding="async" />
          </Link>
        </section>
      ))}

      <footer className="s-end">
        <BackHome className="w-home">← {site.shortName}</BackHome>
      </footer>
    </main>
  );
}
