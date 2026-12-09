import type { ReactNode } from "react";
import { CodeXml, Ear, PencilLine, Share } from "@/components/icons";
import type { Site } from "@/lib/content/schemas";

const ICONS = { listen: Ear, design: PencilLine, build: CodeXml, ship: Share } as const;
const TILTS = [-3, 2, -1];

/**
 * The statement sentence as inline nodes (§5.16): key words in amber pills,
 * tech names as tilted paper labels. One renderer for both versions.
 *
 * `words`: every word becomes a span with an index (`data-i`, class `st-w`) for
 * the scroll fill in the room. Spaces stay plain text, so it reads as one sentence.
 *
 * Reading: a run of tech labels gets visually hidden commas ("React, Next.js,
 * Postgres, and ship"); punctuation right after a label is glued to it (no
 * orphaned ", and" on its own line: the label is one nowrap inline-block). Pills and labels are inline-block, never
 * inline-flex: flex items are blockified, which puts line breaks in innerText.
 */
export function statementNodes(parts: Site["statement"], words = false): ReactNode[] {
  let i = 0;
  let tech = 0;
  const out: ReactNode[] = [];
  const word = (text: string, key: string, className = "") =>
    words ? (
      <span key={key} className={`st-w ${className}`.trim()} data-i={i++}>
        {text}
      </span>
    ) : (
      text
    );

  parts.forEach((part, k) => {
    if (part.kind === "text") {
      let text = part.text;
      // punctuation right after a tech label travels with the label (see below)
      if (parts[k - 1]?.kind === "tech") text = text.replace(/^[,.;:]+/, "");
      text.split(/(\s+)/).forEach((chunk, c) => {
        if (!chunk) return;
        out.push(/^\s+$/.test(chunk) ? chunk : word(chunk, `${k}-${c}`));
      });
      return;
    }
    if (part.kind === "key") {
      const Icon = ICONS[part.icon];
      out.push(
        <span
          key={k}
          className={`statement__key${words ? " st-w st-key" : ""}`}
          data-i={words ? i++ : undefined}
        >
          <Icon aria-hidden="true" className="statement__icon" strokeWidth={2.25} />
          {part.text}
        </span>,
      );
      return;
    }
    const tilt = TILTS[tech++ % TILTS.length];
    const next = parts[k + 1];
    const after = parts[k + 2];
    // "React Next.js Postgres" reads as a list: a hidden comma between labels
    const listed = next?.kind === "text" && !next.text.trim() && after?.kind === "tech";
    const punct = next?.kind === "text" ? (next.text.match(/^[,.;:]+/)?.[0] ?? "") : "";
    // The comma lives INSIDE the label, inline: text after an inline-block gets a
    // space in the accessibility tree ("Postgres , and"), and a positioned
    // (sr-only) span puts line breaks in innerText.
    out.push(
      <span
        key={k}
        className={`statement__tech${words ? " st-w st-tech" : ""}`}
        data-i={words ? i++ : undefined}
        style={{ rotate: `${tilt}deg` }}
      >
        <span className="statement__chip">{part.text}</span>
        {listed && <span className="statement__sep">,</span>}
        {punct}
      </span>,
    );
  });
  return out;
}

/** The statement, fully shown (the /quick and reduced-motion version of §5.16). */
export function Statement({ parts }: { parts: Site["statement"] }) {
  return (
    <p className="statement font-display text-display-m leading-[max(1.38em,calc(1.1em+13px))] font-medium text-cream-100">
      {statementNodes(parts)}
    </p>
  );
}
