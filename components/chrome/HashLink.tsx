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
/** Stops listening for the visitor taking over (see afterHash). */
let unhook = () => {};
const SCROLL_KEYS = new Set(["Home", "End", "PageUp", "PageDown", " ", "ArrowUp", "ArrowDown"]);
const TOOLBAR_KEYS = new Set(["Home", "End", " "]);

/**
 * Run `fn` once the URL shows `#id` (the router pushes the entry a moment after
 * the click), however long that takes. If the visitor scrolls first (wheel,
 * touch, a scroll key), they have taken over: the pending glide is dropped, so
 * it cannot override them.
 */
export function afterHash(id: string, fn: () => void) {
  cancelAnimationFrame(pending);
  unhook();
  const start = performance.now();
  const from = location.href;
  // The visitor took over: no glide, but focus still moves to the target once
  // the hash lands (without scrolling), as a native fragment link would.
  const drop = () => {
    cancelAnimationFrame(pending);
    unhook();
    const focusLater = () => {
      if (location.hash === `#${id}` || performance.now() - start > 1000) {
        pending = 0;
        document.getElementById(id)?.focus({ preventScroll: true });
      } else pending = requestAnimationFrame(focusLater);
    };
    focusLater();
  };
  const onKey = (e: KeyboardEvent) => {
    const t = e.target as Element | null;
    if (!SCROLL_KEYS.has(e.key) || t?.closest("input, textarea, select, [contenteditable], [role=tablist]"))
      return;
    // a toolbar (the bookshelf, the Skills decks in camera mode) uses
    // Home/End/Space; on the shelf Up/Down still scroll the page
    if (TOOLBAR_KEYS.has(e.key) && t?.closest("[role=toolbar]")) return;
    // the Skills decks are vertical toolbars: Up/Down on a card move along a
    // deck (a proof link on a card's back keeps them for the page)
    if (
      (e.key === "ArrowUp" || e.key === "ArrowDown") &&
      !e.altKey &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.shiftKey &&
      t?.closest("[data-flashcards] [role=toolbar] .fcard__flip")
    )
      return;
    drop();
  };
  window.addEventListener("wheel", drop, { capture: true, passive: true });
  window.addEventListener("touchstart", drop, { capture: true, passive: true });
  window.addEventListener("keydown", onKey, true);
  // Back / Forward before the push: that traversal wins, nothing to glide to
  const cancel = () => {
    cancelAnimationFrame(pending);
    pending = 0;
    unhook();
  };
  window.addEventListener("popstate", cancel);
  unhook = () => {
    window.removeEventListener("wheel", drop, true);
    window.removeEventListener("touchstart", drop, true);
    window.removeEventListener("keydown", onKey, true);
    window.removeEventListener("popstate", cancel);
    unhook = () => {};
  };
  // Only ever glide on the new entry, however long the push takes: the browser
  // saves the scroll position of the entry we leave when the router pushes, so
  // a glide that started before the push (a slow, busy page) would become the
  // old entry's Back position. If another navigation lands instead (or nothing
  // lands for a minute), give up without scrolling.
  const wait = () => {
    if (location.hash === `#${id}`) {
      pending = 0;
      unhook();
      fn();
    } else if (location.href !== from || performance.now() - start > 60000) cancel();
    else pending = requestAnimationFrame(wait);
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
