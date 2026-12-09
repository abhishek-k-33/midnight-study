"use client";

import Link from "next/link";
import type { ComponentProps, MouseEvent } from "react";
import { useMotion } from "@/components/motion/MotionProvider";
import { settle } from "@/lib/room/world";

type Props = Omit<ComponentProps<typeof Link>, "href"> & {
  /** Element id on the current page, without "#". The target needs tabIndex={-1}. */
  target: string;
  /**
   * Runs right before focus is moved (focus moves one frame later). The menu sheet
   * closes itself here: closing a modal dialog sends focus back to the Menu button,
   * and the deferred focus then takes it on to the target.
   */
  before?: () => void;
};

/** Move keyboard focus to `id` (one frame later: after the router's scroll, and after a closing dialog). */
export function focusTarget(id: string) {
  requestAnimationFrame(() => document.getElementById(id)?.focus({ preventScroll: true }));
}

/** The pending afterHash loop: a newer click cancels the older one. */
let pending = 0;

/** Run `fn` once the URL shows `#id` (the router pushes the entry a moment after the click). */
function afterHash(id: string, fn: () => void) {
  cancelAnimationFrame(pending);
  const start = performance.now();
  const wait = () => {
    if (location.hash === `#${id}` || performance.now() - start > 1000) {
      pending = 0;
      fn();
    } else pending = requestAnimationFrame(wait);
  };
  wait();
}

/**
 * In-page link (`#id`) built on next/link, so the #hash history entry belongs to
 * the router and Back/Forward stay correct with cacheComponents. A router hash
 * navigation only scrolls, so focus is moved to the target by hand, like a native
 * fragment link would for keyboard and screen-reader users.
 *
 * Camera mode (the room): the router does not scroll (`scroll={false}`). Once it
 * has pushed the new entry, so the entry we came from keeps its real scroll
 * position for Back, Lenis glides to the target: a scene's top is where its
 * camera has settled. RoomMotion ignores this programmatic focus on the section.
 *
 * A click on the hash we are already on is not a navigation, so the router does
 * nothing: we scroll the target into view ourselves (instant, like the router;
 * `scroll-margin-top` keeps it clear of the header).
 *
 * Modified clicks (new tab / window) are left to the browser.
 */
export function HashLink({ target, before, onClick, ...rest }: Props) {
  const { mode, lenis } = useMotion();
  const camera = mode === "camera";

  function handle(e: MouseEvent<HTMLAnchorElement>) {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    before?.();
    const el = document.getElementById(target);
    if (camera && el) {
      afterHash(target, () => {
        if (!el.isConnected) return;
        const y = el.getBoundingClientRect().top + window.scrollY;
        if (lenis) lenis.scrollTo(y, { duration: 1.2, easing: settle });
        else window.scrollTo({ top: y });
        el.focus({ preventScroll: true });
      });
      return;
    }
    if (el && location.hash === `#${target}`) {
      requestAnimationFrame(() => {
        el.scrollIntoView({ block: "start" });
        el.focus({ preventScroll: true });
      });
      return;
    }
    focusTarget(target);
  }
  return <Link href={`#${target}`} scroll={camera ? false : undefined} onClick={handle} {...rest} />;
}
