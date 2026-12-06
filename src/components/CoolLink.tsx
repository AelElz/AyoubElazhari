"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, type MouseEvent } from "react";
import { createRoot } from "react-dom/client";
import { cool } from "@/content/site";
import { store } from "@/lib/store";
import type { WarpFrom } from "@/three/StarWarp";

/** The footer's star on screen (desktop or phone footer, whichever is showing). */
function footerStar(): HTMLElement | null {
  const stars = [...document.querySelectorAll<HTMLElement>(".wordmark-star")].filter((s) => {
    const r = s.getBoundingClientRect();
    return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight;
  });
  return stars[stars.length - 1] ?? null;
}

/**
 * "the cool Ayoub": the star above the footer links turns to chrome, the page
 * blurs, the star fills the screen, then shrinks onto the cool page's hero star.
 */
export function CoolLink() {
  const router = useRouter();

  useEffect(() => {
    router.prefetch(cool.href);
  }, [router]);

  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const star = footerStar();
    let f: WarpFrom;
    if (star) {
      const r = star.getBoundingClientRect();
      f = { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width };
      star.style.visibility = "hidden";
    } else {
      const r = e.currentTarget.getBoundingClientRect();
      f = { x: r.left + r.width / 2, y: r.top - 60, w: 80 };
    }
    e.preventDefault();
    store.lenis?.stop();
    // its own root on <body>, so the star outlives the home page and lands on the cool page
    void import("@/three/StarWarp").then(({ default: StarWarp }) => {
      const host = document.createElement("div");
      document.body.appendChild(host);
      const root = createRoot(host);
      root.render(
        <StarWarp
          from={f}
          onCovered={() => router.push(cool.href)}
          onDone={() => {
            root.unmount();
            host.remove();
          }}
        />,
      );
    });
  };

  return (
    <>
      <Link href={cool.href} onClick={onClick}>
        {cool.label}
      </Link>
    </>
  );
}
