"use client";

import { useLayoutEffect } from "react";
import { putBack, remember, type Place } from "@/lib/motion/place";

/** history entry key → where the page stood on it (this tab, until a reload) */
const places = new Map<string, Place>();
/** the browser restores a moment after we do: hold ours this long (ms) */
const HOLD_MS = 400;

const here = (): Place => ({
  y: window.scrollY,
  width: window.innerWidth,
  height: document.documentElement.scrollHeight,
});
/** undefined without the Navigation API: then the browser's own restore stays. */
const entry = () =>
  (window as unknown as { navigation?: { currentEntry?: { key: string } } }).navigation?.currentEntry?.key;

/**
 * Back (or Forward) to an entry with a #hash: Chromium goes to the start of the #hash
 * the first time, not to where the visitor had scrolled; without a #hash it is exact.
 * So the page remembers its scroll per history entry and returns to it.
 *
 * From another page: React kept this one mounted but hidden, and runs its effects
 * again when it is shown. Within the page: popstate. The visitor's own scroll, tap or
 * key always wins.
 */
export function KeepPlace({ path }: { path: string }) {
  useLayoutEffect(() => {
    let raf = 0;
    const stop = () => cancelAnimationFrame(raf);
    const back = () => {
      stop();
      const saved = location.pathname === path && location.hash ? places.get(entry() ?? "") : undefined;
      if (!saved) return;
      const end = performance.now() + HOLD_MS;
      const hold = () => {
        const y = putBack(saved, here());
        if (y !== null) window.scrollTo({ top: y, behavior: "instant" });
        if (performance.now() < end) raf = requestAnimationFrame(hold);
      };
      hold();
    };
    const save = () => {
      const key = entry();
      if (key && location.pathname === path) remember(places, key, here());
    };
    back();
    const events = new AbortController();
    const on = { capture: true, passive: true, signal: events.signal };
    window.addEventListener("popstate", back, on);
    window.addEventListener("scroll", save, { passive: true, signal: events.signal });
    for (const type of ["wheel", "touchstart", "pointerdown", "keydown"])
      window.addEventListener(type, stop, on);
    return () => {
      stop();
      events.abort();
    };
  }, [path]);
  return null;
}
