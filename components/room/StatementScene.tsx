import type { CSSProperties } from "react";
import { statementNodes } from "@/components/content/Statement";
import type { Site } from "@/lib/content/schemas";
import { sceneDef } from "@/lib/room/world";

/**
 * The statement (DESIGN.md §5.16) on the desk paper: one real sentence in the
 * DOM, every word a span with an index (`data-i`). RoomMotion fills the words
 * in order as the visitor scrolls (`is-on`); amber pills pop and paper labels
 * drop in when their word fills.
 *
 * Without JS, and under reduced motion, the sentence is simply shown filled:
 * the faded "unfilled" look only applies once RoomMotion sets `data-scrub`.
 */
export function StatementScene({ parts }: { parts: Site["statement"] }) {
  const def = sceneDef("statement");
  return (
    <section
      id="statement"
      data-scene="statement"
      data-side={def.side}
      aria-labelledby="statement-title"
      className="scene scene--statement"
      style={{ "--len": def.len } as CSSProperties}
    >
      <div className="scene__hold">
        <div className="paper-sheet">
          <h2 id="statement-title" className="label paper-sheet__label">
            How I work, in one sentence
          </h2>
          <p className="statement statement--paper font-display font-medium" data-statement>
            {statementNodes(parts, true)}
          </p>
        </div>
      </div>
    </section>
  );
}
