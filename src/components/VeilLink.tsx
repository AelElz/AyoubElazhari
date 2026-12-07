"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps, MouseEvent } from "react";
import { blurTo } from "@/lib/pageBlur";

/** A link to another page that leaves with the blur cut (src/lib/pageBlur.ts). */
export function VeilLink({ href, onClick, scroll, ...rest }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const router = useRouter();
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    // new tab / window clicks keep the browser's own behaviour
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    blurTo(() => router.push(href, { scroll: scroll ?? true }));
  };
  return <Link href={href} scroll={scroll} onClick={handle} {...rest} />;
}
