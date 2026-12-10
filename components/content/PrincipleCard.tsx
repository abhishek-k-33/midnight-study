import type { CSSProperties } from "react";
import type { HowPrinciple } from "@/content/how-i-work";

/** Tiny line drawings, 48px, ink 2px strokes (§5.6). Decorative. */
const ICONS: Record<HowPrinciple["icon"], string> = {
  // an ear: listening first
  ear: "M17 30c0-9 5-16 13-16s12 6 12 12c0 7-6 9-8 13s-1 8-6 8-6-3-6-5M24 27c0-4 3-7 6-7s6 3 6 6c0 3-3 4-4 6",
  // a pencil, slanted
  pencil: "M12 36l20-20 6 6-20 20-8 2zM28 20l6 6M12 36l6 6",
  // a browser window with a cursor
  window: "M8 12h32v24H8zM8 19h32M12 15.5h1M16 15.5h1M22 25l8 4-4 1-1 4z",
  // a ruler with ticks
  ruler: "M6 30l26-18 10 14-26 18zM14 30l3 4M19 26l2 3M24 23l3 4M29 19l2 3",
};

/** Index card (§5.6): cream-50, red margin line, faint blue rules, a tilt. Not a link. */
export function PrincipleCard({ principle, tilt = 0 }: { principle: HowPrinciple; tilt?: number }) {
  return (
    <article className="icard" style={{ "--tilt": `${tilt}deg` } as CSSProperties}>
      <svg className="icard__icon" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
        <path d={ICONS[principle.icon]} />
      </svg>
      <h4 className="icard__title">{principle.title}</h4>
      <p className="icard__text">{principle.text}</p>
    </article>
  );
}
