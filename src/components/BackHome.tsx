"use client";

import type { ReactNode } from "react";
import { armReturn } from "@/lib/returnSpot";
import { VeilLink } from "@/components/VeilLink";

/** Link back to the home page, at the section the visitor left from (no reload, no intro), through the blur cut. */
export function BackHome({ className, children, label }: { className?: string; children: ReactNode; label?: string }) {
  return (
    <VeilLink className={className} href="/" scroll={false} onClick={armReturn} aria-label={label}>
      {children}
    </VeilLink>
  );
}
