"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, type ComponentProps } from "react";
import type { Way } from "@/lib/home/passage";
import { WIDE_QUERY } from "@/lib/motion/modes";

type Props = Omit<ComponentProps<typeof Link>, "href" | "onNavigate" | "onPointerEnter" | "onFocus"> & {
  href: string;
  /** how it looks (lib/home/passage.ts); the default is the short fade */
  way?: Way;
  /** the visitor pressed Escape or Back before the page changed */
  onCancel?: () => void;
};

let passage: typeof import("./passage") | null = null;
const desktop = () => window.matchMedia(WIDE_QUERY).matches;
/** Desktop only: once the page is idle, or on hover or focus if that comes first. */
async function load(way: Way) {
  if (!desktop()) return;
  try {
    const m = passage ?? (await import("./passage"));
    if (way === "door") await m.prepare();
    passage = m;
  } catch {
    // no transition then; the next hover tries again
  }
}
/** A click before the script is there waits this long for it, then just goes. */
const WAIT_MS = 400;
/** … and a second click meanwhile is ignored. */
let waiting = false;

/**
 * A link between "/" and the Study with a transition on desktop. It stays a normal link
 * on phones and tablets, and for a new tab (Next skips onNavigate for modified clicks).
 */
export function PassageLink({ way = "fade", href, onCancel, ...rest }: Props) {
  const router = useRouter();
  useEffect(() => {
    if (!window.requestIdleCallback) {
      const id = window.setTimeout(() => load(way), 1500); // Safari
      return () => window.clearTimeout(id);
    }
    const id = window.requestIdleCallback(() => load(way));
    return () => window.cancelIdleCallback(id);
  }, [way]);
  return (
    <Link
      {...rest}
      href={href}
      onPointerEnter={() => load(way)}
      onFocus={() => load(way)}
      onNavigate={(e) => {
        if (!desktop()) return;
        e.preventDefault();
        if (waiting) return;
        const push = () => router.push(href);
        const go = () => {
          waiting = false;
          if (!passage?.cross(way, href, push, onCancel)) push();
        };
        if (passage) return go();
        waiting = true;
        void Promise.race([load(way), new Promise((r) => setTimeout(r, WAIT_MS))]).then(go);
      }}
    />
  );
}
