"use client";

import Link from "next/link";
import type { ComponentProps, MouseEvent } from "react";
import { useMotion } from "@/components/motion/MotionProvider";
import { askTrip, NAV_EVENT } from "@/lib/room/trip";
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

/** Is this key about to scroll the page (and not move inside a field, a tablist, a toolbar)? */
export function scrollsPage(e: KeyboardEvent) {
  const t = e.target as Element | null;
  if (!SCROLL_KEYS.has(e.key) || t?.closest("input, textarea, select, [contenteditable], [role=tablist]"))
    return false;
  // a toolbar (the bookshelf, the Skills decks in camera mode) uses
  // Home/End/Space; on the shelf Up/Down still scroll the page
  if (TOOLBAR_KEYS.has(e.key) && t?.closest("[role=toolbar]")) return false;
  // the Skills decks are vertical toolbars: Up/Down on a card move along a
  // deck (a proof link on a card's back keeps them for the page)
  return !(
    (e.key === "ArrowUp" || e.key === "ArrowDown") &&
    !e.altKey &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.shiftKey &&
    t?.closest("[data-flashcards] [role=toolbar] .fcard__flip")
  );
}

/** Run `fn` once the URL shows `#id`; if the visitor scrolls first, only the focus moves (afterPush). */
export const afterHash = (id: string, fn: () => void) =>
  afterPush(
    () => location.hash === `#${id}`,
    fn,
    () => document.getElementById(id)?.focus({ preventScroll: true }),
  );

/**
 * Run `fn` once the URL is the link's (`landed`; the router pushes the entry a
 * moment after the click), however long that takes. If the visitor scrolls first
 * (wheel, touch, a scroll key), they have taken over: the pending glide is
 * dropped, so it cannot override them, and `dropped` runs instead.
 */
export function afterPush(landed: () => boolean, fn: () => void, dropped?: () => void) {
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
      if (landed() || performance.now() - start > 1000) {
        pending = 0;
        dropped?.();
      } else pending = requestAnimationFrame(focusLater);
    };
    focusLater();
  };
  const onKey = (e: KeyboardEvent) => {
    if (scrollsPage(e)) drop();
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
    if (landed()) {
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
 * position for Back, the room makes a trip to a far scene (lib/room/trip.ts) or
 * Lenis glides to a near one: a scene's top is where its camera has settled.
 * RoomMotion ignores this programmatic focus on the section; on a trip it moves
 * the focus itself, with the page (a cancelled trip leaves it where it was).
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
    window.dispatchEvent(new Event(NAV_EVENT));
    before?.();
    const el = document.getElementById(target);
    if (camera && el) {
      afterHash(target, () => {
        if (!el.isConnected) return;
        const y = el.getBoundingClientRect().top + window.scrollY;
        // a far scene: the room takes the camera (and the focus) straight there
        if (askTrip({ id: target, y })) return;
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
