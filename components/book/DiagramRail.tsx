import { caseStudyMoves } from "@/lib/content/casestudy";
import type { GameIds } from "@/lib/content/game-ids";
import { MoveDiagram } from "./BookMdx";
import { RailSwitch } from "./RailSwitch";

/**
 * Desktop only (§5.9.7): one pinned diagram column beside the moves. It holds a
 * copy of every move's diagram, stacked; RailSwitch shows the one for the move
 * being read. The copies are aria-hidden: each move keeps its own diagram in the
 * reading order (visually hidden on desktop).
 */
export function DiagramRail({ body, ids }: { body: string; ids: GameIds }) {
  const moves = caseStudyMoves(body);
  return (
    <div className="rail" aria-hidden="true" style={{ "--moves": moves.length } as React.CSSProperties}>
      <div className="rail__pin">
        {moves.map((p, i) => (
          <div key={p.n} className={`rail__item${i === 0 ? " is-current" : ""}`} data-n={p.n}>
            <MoveDiagram p={p} ids={ids} hidden />
          </div>
        ))}
      </div>
      <RailSwitch />
    </div>
  );
}
