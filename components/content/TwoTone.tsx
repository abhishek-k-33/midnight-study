import type { JSX } from "react";

interface Props {
  as?: keyof Pick<JSX.IntrinsicElements, "h1" | "h2" | "h3">;
  /** Statement (line 1). */
  a: string;
  /** Muted follow-up (line 2). Omit for a single-tone title like "Let’s talk." */
  b?: string;
  tone?: "night" | "paper";
  /** Indent line 2 by 1em on desktop (§3.3). */
  indent?: boolean;
  className?: string;
  id?: string;
}

/**
 * Two-tone headline (DESIGN.md §3.3): one heading element, two voices, a real
 * line break between them so screen readers read one sentence.
 */
export function TwoTone({ as: Tag = "h2", a, b, tone = "night", indent = true, className = "", id }: Props) {
  const aColour = tone === "night" ? "text-cream-100" : "text-ink-900";
  const bColour = tone === "night" ? "text-mist-400" : "text-ink-500";
  return (
    <Tag id={id} className={`font-display ${className}`}>
      <span className={`tt-a ${aColour}`}>{a}</span>
      {b && (
        <>
          {" "}
          <span className={`tt-b ${indent ? "tt-b--indent" : ""} ${bColour}`}>{b}</span>
        </>
      )}
    </Tag>
  );
}
