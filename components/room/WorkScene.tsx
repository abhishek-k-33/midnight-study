import type { CSSProperties } from "react";
import { SceneCat } from "@/components/cat/SceneCat";
import { ChessBoard, type BoardPiece } from "@/components/chess/ChessBoard";
import { PlaceholderTag } from "@/components/content/PlaceholderTag";
import { ProjectList } from "@/components/content/ProjectList";
import { Scoresheet } from "@/components/content/Scoresheet";
import { PIECE_INFO, legalMoves, type Square } from "@/lib/chess";
import { boardFromProjects, boardLabel, type Project } from "@/lib/content";
import { sceneDef } from "@/lib/room/world";

/**
 * Projects (DESIGN.md §5.8, §4.3, §5.17): the real chessboard in the room.
 *
 *  camera  the text panel (left, measured by RoomMotion like every panel) with
 *          the "All projects" list under it; the board and the scoresheet held
 *          in the free part of the shot, over the side table.
 *  stack / reduced  one panel: text, the board (≥ 44px squares on phones), the
 *          scoresheet, then the list.
 *
 * DOM order = reading order in every mode: intro, board, scoresheet, list.
 */
export function WorkScene({ projects }: { projects: Project[] }) {
  const def = sceneDef("work");
  const board = boardFromProjects(projects);
  const pieces: BoardPiece[] = projects.map((p) => ({
    slug: p.meta.slug,
    type: p.meta.piece,
    square: p.meta.square as Square,
    title: p.meta.title,
    gameNo: p.meta.gameNo,
    // the label pill (§5.8), plain words: "FLAGSHIP PROJECT"
    role: PIECE_INFO[p.meta.piece].tag,
    label: boardLabel(p),
    open: p.meta.caseStudy,
    moves: legalMoves(board, p.meta.square as Square),
  }));
  const anyPlaceholder = projects.some((p) => p.meta.placeholder);

  return (
    <section
      id="work"
      data-scene="work"
      data-side={def.side}
      tabIndex={-1}
      aria-labelledby="work-title"
      className="scene scene--work outline-none"
      style={{ "--len": def.len } as CSSProperties}
    >
      <div className="scene__hold work">
        <div className="scene__panel work__intro">
          <div className="scene__text">
            <p className="label mb-5 flex items-center gap-3 text-mist-400" aria-hidden="true">
              <span className="text-amber-400">01</span>
              <span className="h-px w-10 bg-night-600" />
            </p>
            <h2 id="work-title" className="scene__title font-display">
              <span className="tt-a text-cream-100">Projects.</span>{" "}
              <span className="tt-b tt-b--indent text-mist-400">Every project has a story.</span>
            </h2>
            <p className="work__lede mt-5 max-w-[46ch] text-body text-mist-300">
              Each piece on the board is one project. Pick one to read about it.
            </p>
          </div>
        </div>
        <div className="work__board">
          <ChessBoard pieces={pieces} />
        </div>
        <div className="work__sheet">
          <Scoresheet />
        </div>
        <div className="work__list">
          <ProjectList
            projects={projects}
            headingId="work-all"
            note={anyPlaceholder ? <PlaceholderTag>Draft wording</PlaceholderTag> : null}
          />
        </div>
        {/* Mero behind the table's right end (camera) / the board's top-right corner (stack):
            last in the DOM, so her pet button is the last Tab stop of the scene */}
        <SceneCat place="work" layout="both" />
      </div>
    </section>
  );
}
