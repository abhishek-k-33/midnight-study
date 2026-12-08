import type { CSSProperties } from "react";

/**
 * Handwritten note placed in the room (DESIGN.md §5.4).
 * Everything is given in world units for the two layouts — `wide` (desktop
 * camera) and `stack` (phone / tablet vignette) — and CSS turns world units
 * into pixels with the scene's own scale (`--u`, app/styles/room.css). So the
 * arrow tip lands on the same spot of the art at every screen size.
 *
 * The note is real text; the arrow is aria-hidden. The arrow draws in, then
 * the text fades up (off under reduced motion).
 */

/** Pre-drawn arrows in a 96 × 64 box. Reused, scaled and rotated, never generated. */
const ARROWS = {
  // curls down and back to the left; tip at (16, 51)
  hook: { line: "M70 6c10 18 4 38-16 46-12 5-26 4-38-1", head: "M28 42l-12 9 14 4" },
  // long gentle swoop to the right, ending slightly up; tip at (90, 22)
  swoop: { line: "M6 40c22-26 56-34 84-18", head: "M77 12l13 10-14 6" },
  // short curl upwards; tip at (43, 12)
  curl: { line: "M10 58c-2-22 10-40 32-46", head: "M30 6l13 6-10 11" },
} as const;

type ArrowShape = keyof typeof ARROWS;

interface Place {
  /** note top-left, world units */
  x: number;
  y: number;
  /** arrow box top-left relative to the note, world units */
  ax: number;
  ay: number;
  arrow: ArrowShape;
  /** arrow box scale (1 = 96 × 64 world units) */
  f?: number;
  flip?: boolean;
  rot?: number;
}

interface Props {
  children: React.ReactNode;
  wide: Place;
  stack: Place;
  rotate?: number;
  tone?: "cream" | "amber";
  delay?: number;
}

export function RoomNote({ children, wide, stack, rotate = -3, tone = "cream", delay = 0 }: Props) {
  const style = {
    "--nx-w": wide.x,
    "--ny-w": wide.y,
    "--nx-s": stack.x,
    "--ny-s": stack.y,
    "--rot": `${rotate}deg`,
    "--delay": `${delay}ms`,
  } as CSSProperties;
  return (
    <p className={`room-note room-note--${tone}`} style={style}>
      <span className="room-note__text">{children}</span>
      <Arrow place={wide} mode="wide" />
      <Arrow place={stack} mode="stack" />
    </p>
  );
}

function Arrow({ place, mode }: { place: Place; mode: "wide" | "stack" }) {
  const a = ARROWS[place.arrow];
  const t = `${place.flip ? "scale(-1 1) translate(-96 0)" : ""}${place.rot ? ` rotate(${place.rot} 48 32)` : ""}`;
  const style = { "--ax": place.ax, "--ay": place.ay, "--f": place.f ?? 1 } as CSSProperties;
  return (
    <svg
      viewBox="0 0 96 64"
      aria-hidden="true"
      focusable="false"
      className={`room-note__arrow room-note__arrow--${mode}`}
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g transform={t || undefined}>
        {/* dark underlay keeps the cream line readable where it crosses paper */}
        <g className="room-note__under">
          <path className="l" d={a.line} pathLength={1} vectorEffect="non-scaling-stroke" />
          <path className="h" d={a.head} pathLength={1} vectorEffect="non-scaling-stroke" />
        </g>
        <path className="l" d={a.line} pathLength={1} vectorEffect="non-scaling-stroke" />
        <path className="h" d={a.head} pathLength={1} vectorEffect="non-scaling-stroke" />
      </g>
    </svg>
  );
}
