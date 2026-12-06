"use client";

import { useEffect, useState, type ComponentType } from "react";
import { watchLeavingHome } from "@/lib/returnSpot";

/*
 * Phones get their own light page (src/mobile). The desktop scene (WebGL,
 * Lenis, pinned GSAP timelines) is only downloaded and mounted on wide
 * screens, so a phone never loads three.js or GSAP. A plain import() inside
 * an effect (not next/dynamic, which adds the chunk to every page load).
 */
const QUERY = "(min-width: 768px)";

export function DesktopOnly() {
  const [Desktop, setDesktop] = useState<ComponentType | null>(null);
  const [wide, setWide] = useState(false);

  // (mounted on the home page at every width) remember the spot when a /work link is followed
  useEffect(() => watchLeavingHome(), []);

  useEffect(() => {
    const mq = window.matchMedia(QUERY);
    const sync = () => setWide(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!wide || Desktop) return;
    let live = true;
    import("@/sections/DesktopHome").then((m) => live && setDesktop(() => m.default));
    return () => {
      live = false;
    };
  }, [wide, Desktop]);

  return wide && Desktop ? <Desktop /> : null;
}
