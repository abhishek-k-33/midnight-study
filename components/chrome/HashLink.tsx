"use client";

import Link from "next/link";
import type { ComponentProps, MouseEvent } from "react";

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

/** Move keyboard focus to `id` after the router has scrolled to it. */
export function focusTarget(id: string) {
  requestAnimationFrame(() => document.getElementById(id)?.focus({ preventScroll: true }));
}

/**
 * In-page link (`#id`) built on next/link, so the #hash history entry belongs to
 * the router and Back/Forward stay correct with cacheComponents. A router hash
 * navigation only scrolls, so focus is moved to the target by hand, like a native
 * fragment link would for keyboard and screen-reader users.
 * Modified clicks (new tab / window) are left to the browser.
 */
export function HashLink({ target, before, onClick, ...rest }: Props) {
  function handle(e: MouseEvent<HTMLAnchorElement>) {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    before?.();
    focusTarget(target);
  }
  return <Link href={`#${target}`} onClick={handle} {...rest} />;
}
