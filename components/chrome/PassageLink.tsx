"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";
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
/** On hover or focus, desktop only: "/" stays (nearly) free of script. */
function load() {
  if (passage || !window.matchMedia(WIDE_QUERY).matches) return;
  import("./passage").then(
    (m) => (passage = m),
    () => {}, // no transition then; the next hover tries again
  );
}

/**
 * A link between "/" and the Study with a transition on desktop. It stays a normal link:
 * on phones and tablets, for a new tab (Next skips onNavigate for modified clicks), and
 * when the script is not there yet at the click.
 */
export function PassageLink({ way = "fade", href, onCancel, ...rest }: Props) {
  const router = useRouter();
  return (
    <Link
      {...rest}
      href={href}
      onPointerEnter={load}
      onFocus={load}
      onNavigate={(e) => {
        if (passage?.cross(way, href, () => router.push(href), onCancel)) e.preventDefault();
      }}
    />
  );
}
