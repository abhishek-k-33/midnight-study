import Link from "next/link";
import { PieceIcon } from "@/components/chess/PieceIcon";
import { ArrowRight } from "@/components/icons";
import { PIECE_INFO } from "@/lib/chess";
import type { Project } from "@/lib/content";
import { ResultChip } from "./ResultChip";

const pad2 = (n: number) => String(n).padStart(2, "0");

/**
 * "All projects" (DESIGN.md §4.3 list rows): number · title · one line · tag · arrow.
 * Each row is one link (to its case study) stretched over the row; the rest of
 * the row is plain text. Wide containers get the 5-column row, narrow ones
 * (phones, the camera panel) stack title and line (container query).
 */
export function ProjectList({
  projects,
  headingId,
  note,
}: {
  projects: Project[];
  headingId: string;
  /** e.g. a placeholder tag beside the heading */
  note?: React.ReactNode;
}) {
  return (
    <section className="plist" aria-labelledby={headingId}>
      <div className="plist__head">
        <h3 id={headingId} className="plist__title">
          All projects
        </h3>
        {note}
      </div>
      <ol className="plist__rows">
        {projects.map((p) => {
          const m = p.meta;
          const info = PIECE_INFO[m.piece];
          return (
            <li key={m.slug} className="plist__row link-row">
              <span className="plist__n" aria-hidden="true">
                {pad2(m.gameNo)}
              </span>
              <span className="plist__main">
                {m.caseStudy ? (
                  <Link href={`/work/${m.slug}`} className="plist__link" data-board-link={m.square}>
                    {m.title}
                  </Link>
                ) : (
                  <span className="plist__link">
                    {m.title} <span className="sr-only">(case study coming soon)</span>
                  </span>
                )}
                <span className="plist__line">{m.summary}</span>
              </span>
              <span className="plist__tag">
                <span className="plist__piece">
                  <PieceIcon type={m.piece} size={20} />
                  <span>
                    <span className="plist__piece-name">{info.name}</span>
                    <span className="sr-only"> on {m.square}</span>
                  </span>
                </span>
                <ResultChip result={m.result} />
              </span>
              <ArrowRight aria-hidden="true" className="plist__arrow nudge size-5" strokeWidth={2.25} />
            </li>
          );
        })}
      </ol>
    </section>
  );
}
