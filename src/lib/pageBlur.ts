"use client";

/*
 * Between pages: the same blur cut as the header links (src/lib/pageCut.ts,
 * .page-veil in globals.css), without GSAP so the phone pages stay light.
 * The page blurs out, the next page is opened under the veil (`go`), and that
 * page lifts the veil once it sits where it should (revealPage). If nothing
 * lifts it, it lifts itself, so the site never stays blurred.
 */

const OUT = { duration: 450, easing: "cubic-bezier(0.55, 0.085, 0.68, 0.53)" }; // power2.in
const IN = { delay: 120, duration: 700, easing: "cubic-bezier(0.215, 0.61, 0.355, 1)" }; // power3.out

let leaving = false;
let shown = false;
let fallback = 0;

function getVeil() {
  let v = document.querySelector<HTMLDivElement>(".page-veil");
  if (!v) {
    v = document.createElement("div");
    v.className = "page-veil";
    v.setAttribute("aria-hidden", "true");
    document.body.appendChild(v);
  }
  return v;
}

export function blurTo(go: () => void) {
  if (leaving) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    go();
    return;
  }
  leaving = true;
  const v = getVeil();
  v.getAnimations().forEach((a) => a.cancel());
  v.style.visibility = "visible";
  // out: the current page melts into a soft blur
  const out = v.animate([{ "--veil": 0 }, { "--veil": 1 }], { ...OUT, fill: "forwards" });
  out.onfinish = () => {
    leaving = false;
    shown = true;
    go();
    window.clearTimeout(fallback);
    fallback = window.setTimeout(revealPage, 2500);
  };
}

/** Called by the page opened under the veil, once it is in place: it comes into focus. */
export function revealPage() {
  window.clearTimeout(fallback);
  if (!shown || leaving) return;
  shown = false;
  const v = getVeil();
  v.getAnimations().forEach((a) => a.cancel());
  // a beat for the new page to render sharp under the veil, then it comes into focus
  const inn = v.animate([{ "--veil": 1 }, { "--veil": 0 }], { ...IN, fill: "backwards" });
  inn.onfinish = () => {
    v.style.visibility = "hidden";
  };
}
