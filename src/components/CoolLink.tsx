"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import { cool } from "@/content/site";
import { store } from "@/lib/store";
import type { WarpFrom } from "@/three/StarWarp";

const StarWarp = dynamic(() => import("@/three/StarWarp"), { ssr: false });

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
 * blurs, and the star flies into the screen before the cool page opens.
 */
export function CoolLink() {
  const router = useRouter();
  const [from, setFrom] = useState<WarpFrom | null>(null);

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
    setFrom(f);
  };

  return (
    <>
      <Link href={cool.href} onClick={onClick}>
        {cool.label}
      </Link>
      {from ? createPortal(<StarWarp from={from} onDone={() => router.push(cool.href)} />, document.body) : null}
    </>
  );
}
