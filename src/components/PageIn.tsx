"use client";

import { useEffect } from "react";
import { revealPage } from "@/lib/pageBlur";

/** For pages opened through the blur cut that have no reveal of their own: open at the top, then come into focus. */
export function PageIn() {
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    const raf = requestAnimationFrame(revealPage);
    return () => cancelAnimationFrame(raf);
  }, []);
  return null;
}
