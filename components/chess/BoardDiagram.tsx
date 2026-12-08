import { PIECE_INFO, squareColour, toCoord, type Board, type Square } from "@/lib/chess";
import { PieceIcon } from "./PieceIcon";

interface Props {
  board: Board;
  /** Squares to mark with a legal-move dot. */
  moves?: Square[];
  /** Which piece the dots belong to (outlined square). */
  from?: Square;
  titles: Record<string, string>;
  number: number;
  caption: string;
}

/** Grid placement for a square: column = file, row counted from the top (rank 8). */
function place(square: Square) {
  const { file, rank } = toCoord(square);
  return { gridColumn: file + 1, gridRow: 8 - rank };
}

const FILE_NAMES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;

/**
 * Static board diagram in chess-book style (DESIGN.md §5.8 colours, §5.9 frame).
 * Server-rendered, no JS. The squares are one CSS checker background; only
 * pieces, move dots and coordinates are elements. The board is one labelled
 * image; the project list next to it carries the real content.
 */
export function BoardDiagram({ board, moves = [], from, titles, number, caption }: Props) {
  const description =
    board.pieces.map((p) => `${PIECE_INFO[p.type].name} on ${p.square}: ${titles[p.id] ?? p.id}`).join("; ") +
    (from && moves.length
      ? `. Dots mark the ${PIECE_INFO[board.at(from)!.type].name.toLowerCase()}'s ${moves.length} legal moves.`
      : ".");

  return (
    <figure className="board-diagram">
      <div className="board-diagram__mat">
        <div className="board-diagram__grid" role="img" aria-label={`Diagram ${number}. ${description}`}>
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
          {board.pieces.map((p) => (
            <span key={p.id} className="board-diagram__piece" style={place(p.square)}>
              <PieceIcon type={p.type} variant="board" size="78%" />
            </span>
          ))}
          {moves.map((sq) => (
            <span key={sq} className="board-diagram__dot" style={place(sq)} />
          ))}
        </div>
      </div>
      <figcaption className="board-diagram__caption">
        <span className="font-display italic font-semibold text-cream-100">Diagram {number}.</span> {caption}
      </figcaption>
    </figure>
  );
}
