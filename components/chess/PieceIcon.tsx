import type { PieceType } from "@/lib/chess";

/**
 * Chess figurines drawn on a 24px grid (DESIGN.md §9: inline SVG, not font
 * glyphs). `outline` = currentColor strokes for text contexts;
 * `board` = cream "white" piece with ink outline (§5.8).
 */

const BASE = "M6.5 21v-1.4c0-.9.7-1.6 1.6-1.6h7.8c.9 0 1.6.7 1.6 1.6V21z";

/** The figurine paths (24px grid); also drawn as silhouettes on the room's cork board. */
export const PIECE_SHAPES: Record<PieceType, React.ReactNode> = {
  pawn: (
    <>
      <circle cx="12" cy="7.2" r="3.1" />
      <path d="M9.6 11.2h4.8l1.4 6.8H8.2z" />
      <path d={BASE} />
    </>
  ),
  rook: (
    <>
      <path d="M7 4h2.2v2h1.7V4h2.2v2h1.7V4H17v4.2l-1.6 1.4V18H8.6V9.6L7 8.2z" />
      <path d="M8.6 9.6h6.8" />
      <path d={BASE} />
    </>
  ),
  bishop: (
    <>
      <circle cx="12" cy="3.6" r="1.3" />
      <path d="M12 5.2c2.9 1.8 4.2 4.6 2.6 7.3H9.4C7.8 9.8 9.1 7 12 5.2z" />
      <path d="M13.3 7.4l-2 2.4" />
      <path d="M9.9 12.5h4.2l1.2 5.5H8.7z" />
      <path d={BASE} />
    </>
  ),
  knight: (
    <>
      <path d="M8.2 18c0-3.3 2.2-5.1 2.9-6.9-1.5.6-2.9 1.4-4.1 1.1-1-.3-1.3-1.4-.6-2.3 1.3-1.5 2.8-3.4 3.6-5.2l.5-1.4 1.4 1.3c3.2.3 5.8 2.9 5.8 7.3 0 2.6-.9 4.6-1.4 6.1z" />
      <circle cx="11.2" cy="7.8" r=".55" className="piece-eye" />
      <path d={BASE} />
    </>
  ),
  queen: (
    <>
      <path d="M5.6 8.4L8.2 15h7.6l2.6-6.6-3.3 3.2L12 6.4l-3.1 5.2z" />
      <circle cx="5.4" cy="7.2" r="1.25" />
      <circle cx="12" cy="5" r="1.25" className="piece-accent" />
      <circle cx="18.6" cy="7.2" r="1.25" />
      <path d="M8.2 15l.6 3h6.4l.6-3" />
      <path d={BASE} />
    </>
  ),
  king: (
    <>
      <path d="M12 2.4v4.2M10.1 4.4h3.8" />
      <path d="M7.2 9.6c0-1.8 1.6-2.8 4.8-2.8s4.8 1 4.8 2.8L15.4 15H8.6z" />
      <path d="M8.6 15l.4 3h6l.4-3" />
      <path d={BASE} />
    </>
  ),
};

interface Props {
  type: PieceType;
  variant?: "outline" | "board";
  className?: string;
  size?: number | string;
}

export function PieceIcon({ type, variant = "outline", className, size = 20 }: Props) {
  const board = variant === "board";
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
      className={`piece piece--${variant} ${className ?? ""}`}
      fill={board ? "var(--color-cream-50)" : "none"}
      stroke={board ? "var(--color-ink-900)" : "currentColor"}
      strokeWidth={board ? 1.5 : 1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {PIECE_SHAPES[type]}
    </svg>
  );
}
