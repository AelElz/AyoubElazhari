"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { nav, portrait, site } from "@/content/site";
import { jumpToTarget } from "@/lib/pageCut";

export function Header() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const header = root.current;
    const print = document.getElementById("contact-print");
    const footer = document.getElementById("contact");
    if (!header || !print || !footer) return;

    // Both edges scroll in normal flow, including while the canvas is pinned.
    const updateTheme = () => {
      const y = header.offsetHeight / 2;
      header.classList.toggle("on-paper", print.getBoundingClientRect().bottom <= y && footer.getBoundingClientRect().top > y);
    };
    updateTheme();
    window.addEventListener("scroll", updateTheme, { passive: true });
    window.addEventListener("resize", updateTheme);
    return () => {
      window.removeEventListener("scroll", updateTheme);
      window.removeEventListener("resize", updateTheme);
    };
  }, []);

  return (
    <>
    <header ref={root} className="site-header" id="site-header">
      <button className="logo" onClick={() => jumpToTarget("top")} aria-label={`${site.name}, back to top`}>
        <span className="logo-star" aria-hidden />
        <span>{site.shortName}</span>
      </button>
      <nav className="nav" aria-label="Main">
        {nav.map((item) => {
          const link = (
            <button key={item.target} className="nav-link" onClick={() => jumpToTarget(item.target)}>
              {item.label}{item.target === "contact" && <span aria-hidden>↗</span>}
            </button>
          );
          if (item.target !== "projects") return link;
          // "projects" reveals a second pill on hover / focus that opens the full /work page
          return (
            <span key={item.target} className="nav-item">
              {link}
              <span className="nav-more">
                <Link className="nav-more-link" href="/work">
                  more projects <span aria-hidden>↗</span>
                </Link>
              </span>
            </span>
          );
        })}
      </nav>
    </header>
    {/* Bottom-right corner, mirrors the logo top-left. Same colour switching as the header. */}
    <ul className="corner-tags" id="corner-tags" aria-label="Disciplines">
      {portrait.tags.map((t) => (
        <li key={t}>{t}</li>
      ))}
      <li className="corner-star" aria-hidden />
    </ul>
    </>
  );
}
