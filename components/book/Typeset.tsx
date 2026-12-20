import type { CSSProperties } from "react";

/** §5.9.11: 18ms per character, capped at 600ms per heading. */
const STEP = 18;
const CAP = 600;

/**
 * Heading text set for the typeset reveal (DESIGN.md §5.9.11): characters in
 * spans with their delay, words kept whole so lines still break at spaces.
 * Server-rendered and visible by default (no JS = plain text). TypesetArm (client)
 * hides and types the headings that are below the fold when it arms; reduced
 * motion never arms. Screen readers get the plain title once, from an sr-only
 * span: the per-letter spans are aria-hidden (some readers announce inline
 * spans one letter at a time). The heading's id and anchors are on the parent.
 */
/** Words and spaces, each word with the index of its first character. */
function split(text: string) {
  const parts: { text: string; at: number; space: boolean }[] = [];
  let at = 0;
  for (const t of text.split(/(\s+)/)) {
    if (t) parts.push({ text: t, at, space: /^\s+$/.test(t) });
    at += [...t].length;
  }
  return { parts, n: at };
}

/** How long a heading takes to type (ms), e.g. to show a mark after it. */
export function typesetTotal(text: string) {
  const { n } = split(text);
  return Math.round(Math.min(STEP, CAP / Math.max(1, n)) * n);
}

export function Typeset({ text }: { text: string }) {
  const { parts, n } = split(text);
  const step = Math.min(STEP, CAP / Math.max(1, n));
  const last = parts.findLastIndex((w) => !w.space);
  return (
    <span
      className="ts"
      style={
        { "--ts-total": `${typesetTotal(text)}ms`, "--ts-step": `${Math.round(step)}ms` } as CSSProperties
      }
    >
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {parts.map((w, wi) =>
          w.space ? (
            w.text
          ) : (
            <span key={w.at} className="ts-w">
              {[...w.text].map((c, ci) => (
                <span
                  key={ci}
                  className="ts-c"
                  style={{ "--d": `${Math.round(step * (w.at + ci))}ms` } as CSSProperties}
                >
                  {c}
                </span>
              ))}
              {/* the resting caret, inside the last word so it never wraps alone */}
              {wi === last && <span className="ts-caret" aria-hidden="true" />}
            </span>
          ),
        )}
      </span>
    </span>
  );
}
