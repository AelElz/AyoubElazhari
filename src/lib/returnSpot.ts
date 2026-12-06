"use client";

/*
 * "Back" from a project page returns to the spot on the home page the visitor
 * left from, without reloading the site or replaying the intro.
 *
 * Leaving home for /work…: the scroll position is saved (saveSpot).
 * A back link (or the browser's back button) on those pages arms the return
 * (armReturn). The home page reads it (peekSpot), jumps there, then clears it (doneReturn).
 */

const SPOT = "home-spot";
const ARMED = "home-return";

type Spot = { y: number; w: number; h: number };

function read<T>(key: string): T | null {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function saveSpot() {
  try {
    const spot: Spot = { y: Math.round(window.scrollY), w: window.innerWidth, h: window.innerHeight };
    sessionStorage.setItem(SPOT, JSON.stringify(spot));
  } catch {
    /* private mode: just no return spot */
  }
}

export function armReturn() {
  try {
    if (sessionStorage.getItem(SPOT)) sessionStorage.setItem(ARMED, "1");
  } catch {
    /* ignore */
  }
}

/** True when the home page is being opened by a back link: skip the intro. */
export function returnPending() {
  if (typeof window === "undefined") return false;
  try {
    return sessionStorage.getItem(ARMED) === "1" && !!sessionStorage.getItem(SPOT);
  } catch {
    return false;
  }
}

/** The saved spot when a back link armed the return, else null. Call doneReturn() once used. */
export function peekSpot(): Spot | null {
  return returnPending() ? read<Spot>(SPOT) : null;
}

/** The return has happened: later visits to the home page start normally. */
export function doneReturn() {
  try {
    sessionStorage.removeItem(ARMED);
  } catch {
    /* ignore */
  }
}

/** On the home page: remember the scroll position whenever a link to /work… is followed. */
export function watchLeavingHome() {
  const onClick = (e: MouseEvent) => {
    const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
    if (!a) return;
    const url = new URL(a.href, location.href);
    if (url.origin === location.origin && /^\/(work|the-cool-ayoub)/.test(url.pathname)) saveSpot();
  };
  document.addEventListener("click", onClick, true);
  return () => document.removeEventListener("click", onClick, true);
}

/*
 * The browser's back button returns to the spot too. Registered once for the
 * whole visit (not in a component effect: Next unmounts the /work page inside
 * its own popstate handler, which would remove the listener before it ran).
 */
if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => {
    if (location.pathname === "/") armReturn();
  });
}
