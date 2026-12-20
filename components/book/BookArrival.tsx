"use client";

import { useEffect } from "react";
import { useMotion } from "@/components/motion/MotionProvider";
import { settleVeil, VEIL_ID } from "@/components/chess/flip";
import { gameIds } from "@/lib/content/game-ids";

/**
 * The chess-book page's small client brain (DESIGN.md §8.5, §5.9.11):
 *  - claims the board's veil (if the visitor came by the flip): it already lies over
 *    the page's first screen, so one 160ms fade hands over;
 *  - arms the typeset reveal: headings below the fold type themselves in once
 *    they scroll into view; the title types in after the veil has gone. Headings
 *    already on screen when it arms are left alone (no flash). Reduced motion: off.
 */
export function BookArrival({ slug }: { slug: string }) {
  const { mode } = useMotion();

  useEffect(() => {
    const root = document.documentElement;
    // this game's book: another game may stay mounted, hidden, beside it (Activity)
    const book = document.getElementById(gameIds(slug).content)?.querySelector<HTMLElement>(".book");
    if (!book) return;
    const viaVeil = !!document.getElementById(VEIL_ID);
    if (mode === "reduced") {
      // a veil left over from a mode change: just remove it
      document.getElementById(VEIL_ID)?.remove();
      return;
    }
    const heads = [...book.querySelectorAll<HTMLElement>(".ts")];
    const vh = window.innerHeight;
    const title = book.querySelector<HTMLElement>(".book__title .ts");
    const later = heads.filter((h) => {
      if (h === title) return viaVeil;
      return h.getBoundingClientRect().top > vh;
    });
    later.forEach((h) => h.classList.add("ts--armed"));
    root.classList.add("ts-on");

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting || e.target === title) continue;
          e.target.classList.add("ts--go");
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    later.forEach((h) => h !== title && io.observe(h));

    let live = true;
    if (viaVeil) {
      void settleVeil(book).then(() => {
        if (live) title?.classList.add("ts--go");
      });
    }
    return () => {
      live = false;
      io.disconnect();
      // the page may be hidden and shown again (the router keeps it): start clean,
      // or the armed headings would stay invisible
      heads.forEach((h) => h.classList.remove("ts--armed", "ts--go"));
      root.classList.remove("ts-on");
    };
  }, [mode, slug]);

  return null;
}
