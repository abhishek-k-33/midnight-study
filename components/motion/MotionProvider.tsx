"use client";

import type Lenis from "lenis";
import { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { REDUCED_QUERY, WIDE_QUERY, resolveMode, type MotionMode } from "@/lib/motion/modes";

/**
 * One source of truth for motion (DESIGN.md §8): which of the three modes the
 * page is in, and the Lenis instance in camera mode. Components read it with
 * `useMotion()`; nothing else calls matchMedia for motion.
 *
 * - Sets `data-motion="camera|stack|reduced"` on <html> for CSS and tests.
 * - Lenis (§8.3: lerp 0.1, wheel ×1) only in camera mode, loaded on demand so
 *   phones and reduced-motion visitors never download it. Touch keeps native
 *   scroll (Lenis' default), and it is destroyed when the mode changes or the
 *   page is hidden (cacheComponents keeps hidden pages mounted; effects clean up).
 *
 * The server cannot know the mode: it renders as "stack" and the layout itself
 * is pure CSS (media queries), so first paint is right without JS.
 */

interface Motion {
  mode: MotionMode;
  lenis: Lenis | null;
}

const MotionContext = createContext<Motion>({ mode: "stack", lenis: null });

export const useMotion = () => useContext(MotionContext);

function subscribe(onChange: () => void) {
  const queries = [window.matchMedia(REDUCED_QUERY), window.matchMedia(WIDE_QUERY)];
  queries.forEach((q) => q.addEventListener("change", onChange));
  return () => queries.forEach((q) => q.removeEventListener("change", onChange));
}
const getMode = (): MotionMode =>
  resolveMode(window.matchMedia(REDUCED_QUERY).matches, window.matchMedia(WIDE_QUERY).matches);
const getServerMode = (): MotionMode => "stack";

export function MotionProvider({ children }: { children: React.ReactNode }) {
  const mode = useSyncExternalStore(subscribe, getMode, getServerMode);
  const [lenis, setLenis] = useState<Lenis | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.motion = mode;
    return () => {
      delete root.dataset.motion;
    };
  }, [mode]);

  useEffect(() => {
    if (mode !== "camera") return;
    let live = true;
    let instance: Lenis | null = null;
    void import("lenis")
      .then(({ default: LenisClass }) => {
        if (!live) return;
        instance = new LenisClass({
          lerp: 0.1,
          wheelMultiplier: 1,
          autoRaf: true,
          // dialogs and anything marked scroll on their own
          prevent: (node) => node instanceof Element && !!node.closest("dialog, [data-lenis-prevent]"),
          // a box on the page that scrolls (the contact message) gets the wheel
          // only while it can still move that way; otherwise Lenis takes it. (A
          // blanket data-lenis-prevent let the wheel through to the page itself
          // mid-glide: the page jumped, then Lenis pulled it back, a jitter.)
          allowNestedScroll: true,
        });
        setLenis(instance);
      })
      // chunk failed (e.g. an old tab after a deploy): native scroll still works
      .catch(() => {});
    // Lenis ignores native scrolling while it glides (a nav click, a focus move):
    // a scroll key pressed mid-glide stops the glide, so the key's own scroll wins.
    const KEYS = new Set(["Home", "End", "PageUp", "PageDown", " ", "ArrowUp", "ArrowDown"]);
    const TAB_KEYS = new Set(["Home", "End", " ", "ArrowUp", "ArrowDown"]);
    // a toolbar (the bookshelf, the Skills decks in camera mode) uses Home/End
    // to move and Space to press (a spine, a card); Up/Down are the shelf's
    // page keys (the decks take them below)
    const TOOLBAR_KEYS = new Set(["Home", "End", " "]);
    const onKey = (e: KeyboardEvent) => {
      if (!instance || instance.isScrolling !== "smooth" || !KEYS.has(e.key)) return;
      const t = e.target as Element | null;
      // form fields use the keys themselves
      if (t?.closest("input, textarea, select, [contenteditable]")) return;
      // a tablist (How I work) or a toolbar (the bookshelf, the decks) uses these to move
      // focus or pick: they must not stop the glide a focus move started
      // (Page Up/Down still do)
      if (TAB_KEYS.has(e.key) && t?.closest("[role=tablist]")) return;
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
      // reset(): stop where we are and sync to the page, without swallowing the key's scroll
      instance.reset();
    };
    // Back/Forward mid-glide: let the browser's restored position win
    const onPop = () => instance?.reset();
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("popstate", onPop);
    return () => {
      live = false;
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("popstate", onPop);
      instance?.destroy();
      setLenis(null);
    };
  }, [mode]);

  return <MotionContext.Provider value={{ mode, lenis }}>{children}</MotionContext.Provider>;
}
