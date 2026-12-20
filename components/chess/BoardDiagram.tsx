import { PIECE_INFO, squareColour, toCoord, type Board, type Square } from "@/lib/chess";
import { PieceIcon } from "./PieceIcon";

interface Props {
  board: Board;
  /** Squares to mark with a legal-move dot. */
  moves?: Square[];
  /** Which piece the dots or the arrow belong to (outlined square). */
  from?: Square;
  /** Draw a move arrow from → to, with a ring on the target (case-study diagrams). */
  to?: Square;
  /** Project titles by piece id, for the accessible description (optional in case-study diagrams). */
  titles?: Record<string, string>;
  number: number;
  caption: string;
  /** night (room, /quick) or paper (the chess book) caption colours. */
  tone?: "night" | "paper";
  className?: string;
  /** A visual copy of a diagram that is also in the reading order (aria-hidden). */
  hidden?: boolean;
  /**
   * Makes the arrow's SVG marker id unique in the document. Needed wherever the
   * same move can be drawn twice (the book's inline diagram + its rail copy, or
   * two games kept mounted by Activity).
   */
  idPrefix?: string;
}

/** Grid placement for a square: column = file, row counted from the top (rank 8). */
function place(square: Square) {
  const { file, rank } = toCoord(square);
  return { gridColumn: file + 1, gridRow: 8 - rank };
}

/** Centre of a square in a 0–8 box (y counted from the top). */
function centre(square: Square) {
  const { file, rank } = toCoord(square);
  return [file + 0.5, 7.5 - rank] as const;
}

/**
 * A chess-book move arrow (§5.9.7): one ink-outlined amber stroke from the piece to
 * its target; a knight's arrow bends once (long leg first). It stops short of the
 * target centre so the head sits inside the target ring.
 */
function MoveArrow({ from, to, knight, id }: { from: Square; to: Square; knight: boolean; id: string }) {
  const [x1, y1] = centre(from);
  const [x2, y2] = centre(to);
  const pts: [number, number][] = [[x1, y1]];
  if (knight) pts.push(Math.abs(x2 - x1) > Math.abs(y2 - y1) ? [x2, y1] : [x1, y2]);
  const [px, py] = pts[pts.length - 1];
  const len = Math.hypot(x2 - px, y2 - py);
  const k = (len - 0.3) / len;
  pts.push([px + (x2 - px) * k, py + (y2 - py) * k]);
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(3)} ${y.toFixed(3)}`).join(" ");
  return (
    <svg className="board-diagram__arrow" viewBox="0 0 8 8" aria-hidden="true" focusable="false">
      <defs>
        <marker
          id={id}
          viewBox="0 0 4 4"
          refX="1.2"
          refY="2"
          markerWidth="2.6"
          markerHeight="2.6"
          orient="auto-start-reverse"
          markerUnits="strokeWidth"
        >
          <path d="M0 0L4 2L0 4z" className="board-diagram__arrowhead" />
        </marker>
      </defs>
      <path d={d} className="board-diagram__arrowline" markerEnd={`url(#${id})`} />
    </svg>
  );
}

const FILE_NAMES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;

/**
 * Static board diagram in chess-book style (DESIGN.md §5.8 colours, §5.9 frame).
 * Server-rendered, no JS. The squares are one CSS checker background; only
 * pieces, move dots and coordinates are elements. The board is one labelled
 * image; the project list next to it carries the real content.
 */
export function BoardDiagram({
  board,
  moves = [],
  from,
  to,
  titles = {},
  number,
  caption,
  tone = "night",
  className = "",
  hidden = false,
  idPrefix = "board",
}: Props) {
  const mover = from ? board.at(from) : undefined;
  const moverName = mover ? PIECE_INFO[mover.type].name.toLowerCase() : "";
  const description =
    (board.pieces.length
      ? board.pieces
          .map((p) => `${PIECE_INFO[p.type].name} on ${p.square}${titles[p.id] ? `: ${titles[p.id]}` : ""}`)
          .join("; ")
      : "An empty board") +
    (!mover && to
      ? `, with ${to} circled.`
      : mover && to
        ? `. An arrow shows the ${moverName} going from ${from} to ${to}.`
        : mover && moves.length
          ? `. Dots mark the ${moverName}'s ${moves.length} legal moves.`
          : ".");

  return (
    <figure className={`board-diagram board-diagram--${tone} ${className}`} aria-hidden={hidden || undefined}>
      <div className="board-diagram__mat">
        <div
          className="board-diagram__grid"
          role={hidden ? undefined : "img"}
          aria-label={hidden ? undefined : `Diagram ${number}. ${description}`}
        >
          {FILE_NAMES.map((f, i) => (
            <span
              key={f}
              className={`board-diagram__coord board-diagram__coord--file is-${squareColour(`${f}1`)}`}
              style={{ gridColumn: i + 1, gridRow: 8 }}
            >
              {f}
            </span>
          ))}
          {[8, 7, 6, 5, 4, 3, 2, 1].map((r) => (
            <span
              key={r}
              className={`board-diagram__coord board-diagram__coord--rank is-${squareColour(`a${r}` as Square)}`}
              style={{ gridColumn: 1, gridRow: 9 - r }}
            >
              {r}
            </span>
          ))}
          {from && <span className="board-diagram__from" style={place(from)} />}
          {to && <span className="board-diagram__to" style={place(to)} />}
          {board.pieces.map((p) => (
            <span key={p.id} className="board-diagram__piece" style={place(p.square)}>
              <PieceIcon type={p.type} variant="board" size="78%" />
            </span>
          ))}
          {moves.map((sq) => (
            <span key={sq} className="board-diagram__dot" style={place(sq)} />
          ))}
          {from && to && (
            <MoveArrow
              from={from}
              to={to}
              knight={mover?.type === "knight"}
              id={`${idPrefix}-ah-${from}-${to}`}
            />
          )}
        </div>
      </div>
      <figcaption className="board-diagram__caption">
        <span
          className={`font-display font-semibold italic ${tone === "paper" ? "text-ink-900" : "text-cream-100"}`}
        >
          Diagram {number}.
        </span>{" "}
        {caption}
      </figcaption>
    </figure>
  );
}
