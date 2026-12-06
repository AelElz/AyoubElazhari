"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { armReturn } from "@/lib/returnSpot";

/** Link back to the home page, at the section the visitor left from (no reload, no intro). */
export function BackHome({ className, children, label }: { className?: string; children: ReactNode; label?: string }) {
  return (
    <Link className={className} href="/" scroll={false} onClick={armReturn} aria-label={label}>
      {children}
    </Link>
  );
}
