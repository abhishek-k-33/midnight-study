"use client";

import { useEffect, useRef } from "react";

/**
 * Swaps the pinned diagram to the move being read: the last move whose top has
 * passed a line 40% down the viewport (the first move before that). Works for a
 * jump straight to the end of the page too. Plain class toggles (no re-render);
 * the crossfade is CSS and is skipped under reduced motion.
 */
export function RailSwitch() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const rail = ref.current?.parentElement;
    const scope = rail?.parentElement;
    if (!rail || !scope) return;
    const items = [...rail.querySelectorAll<HTMLElement>(".rail__item")];
    const sections = [...scope.querySelectorAll<HTMLElement>("[data-move]")];
    let raf = 0;
    const update = () => {
      raf = 0;
      const line = window.innerHeight * 0.4;
      let n = sections[0]?.dataset.move ?? "1";
      for (const s of sections) if (s.getBoundingClientRect().top <= line) n = s.dataset.move ?? n;
      items.forEach((el) => el.classList.toggle("is-current", el.dataset.n === n));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);
  return <span ref={ref} hidden />;
}
