/**
 * Handwritten note (DESIGN.md §5.4): Kalam text + a pre-drawn hand arrow.
 * The text is real text; the arrow is decorative.
 */
const ARROWS = {
  // A hook that curls down and to the left.
  hook: "M52 4c6 14 2 30-14 36-8 3-18 2-26-2",
  // A long gentle swoop to the right.
  swoop: "M4 30c18-20 44-26 70-14",
  // Curls from the note back to the left (points at something before it).
  left: "M76 8c-8 22-30 32-64 26",
} as const;

const HEADS = {
  hook: "M20 29l-9 9 12 3",
  swoop: "M64 8l10 8-11 5",
  left: "M23 26l-11 8 12 5",
} as const;

interface Props {
  children: React.ReactNode;
  arrow?: keyof typeof ARROWS;
  tone?: "cream" | "amber";
  rotate?: number;
  className?: string;
  arrowClassName?: string;
}

export function HandNote({
  children,
  arrow,
  tone = "cream",
  rotate = -3,
  className = "",
  arrowClassName = "",
}: Props) {
  const colour = tone === "amber" ? "text-amber-400" : "text-cream-100";
  return (
    <p
      className={`relative max-w-[18ch] font-hand text-hand-l ${colour} ${className}`}
      style={{ rotate: `${rotate}deg` }}
    >
      {children}
      {arrow && (
        <svg
          viewBox="0 0 80 48"
          width="80"
          height="48"
          aria-hidden="true"
          focusable="false"
          className={`pointer-events-none absolute ${arrowClassName}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d={ARROWS[arrow]} />
          <path d={HEADS[arrow]} />
        </svg>
      )}
    </p>
  );
}
