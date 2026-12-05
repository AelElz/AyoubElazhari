import type { CSSProperties } from "react";

type P = { x?: number; y?: number; mx?: number; my?: number; fs?: number; mfs?: number };

/** Inline CSS vars for the .at / .pw / .fs helpers (values are Figma px). */
export function pos({ x, y, mx, my, fs, mfs }: P, extra?: CSSProperties): CSSProperties {
  const v: Record<string, number> = {};
  if (x !== undefined) v["--x"] = x;
  if (y !== undefined) v["--y"] = y;
  if (mx !== undefined) v["--mx"] = mx;
  if (my !== undefined) v["--my"] = my;
  if (fs !== undefined) v["--fs"] = fs;
  if (mfs !== undefined) v["--mfs"] = mfs;
  return { ...(v as CSSProperties), ...extra };
}

/** calc() string for a Figma px value in stage units. */
export const s = (n: number) => `calc(${n} * var(--s))`;
/** calc() string for a Figma px value in page units. */
export const w = (n: number) => `calc(${n} * var(--w))`;
