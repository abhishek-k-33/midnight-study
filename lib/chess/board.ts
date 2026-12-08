import { isOnBoard, isSquare, toCoord, toSquare } from "./squares";
import type { Coord, PieceType, PlacedPiece, Square } from "./types";

/**
 * The project board. Every piece is one colour (White, the projects), so a
 * piece can never move onto or through another piece: there is nothing to
 * capture. That is the "blocking" rule from the brief.
 */
export class Board {
  readonly pieces: readonly PlacedPiece[];
  private readonly bySquare: ReadonlyMap<Square, PlacedPiece>;

  private constructor(pieces: readonly PlacedPiece[], bySquare: Map<Square, PlacedPiece>) {
    this.pieces = pieces;
    this.bySquare = bySquare;
  }

  /**
   * Build a board. Throws if a square is invalid or used twice, because the
   * position would be meaningless. Use `validateBoard` for a full report.
   */
  static from(pieces: readonly PlacedPiece[]): Board {
    const map = new Map<Square, PlacedPiece>();
    for (const piece of pieces) {
      if (!isSquare(piece.square)) {
        throw new Error(`Piece "${piece.id}" is on an invalid square "${piece.square}"`);
      }
      const existing = map.get(piece.square);
      if (existing) {
        throw new Error(`Pieces "${existing.id}" and "${piece.id}" are both on ${piece.square}`);
      }
      map.set(piece.square, piece);
    }
    return new Board([...pieces], map);
  }

  at(square: Square): PlacedPiece | undefined {
    return this.bySquare.get(square);
  }

  isEmpty(square: Square): boolean {
    return !this.bySquare.has(square);
  }

  find(id: string): PlacedPiece | undefined {
    return this.pieces.find((p) => p.id === id);
  }
}

type Dir = readonly [df: number, dr: number];

const ORTHOGONAL: readonly Dir[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const DIAGONAL: readonly Dir[] = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];
const ALL_DIRS: readonly Dir[] = [...ORTHOGONAL, ...DIAGONAL];
const KNIGHT_JUMPS: readonly Dir[] = [
  [1, 2],
  [2, 1],
  [2, -1],
  [1, -2],
  [-1, -2],
  [-2, -1],
  [-2, 1],
  [-1, 2],
];

function step(from: Coord, [df, dr]: Dir, n = 1): Coord {
  return { file: from.file + df * n, rank: from.rank + dr * n };
}

function slide(board: Board, from: Coord, dirs: readonly Dir[]): Square[] {
  const out: Square[] = [];
  for (const dir of dirs) {
    for (let n = 1; n < 8; n++) {
      const c = step(from, dir, n);
      if (!isOnBoard(c)) break;
      const sq = toSquare(c);
      if (!board.isEmpty(sq)) break; // blocked by another project piece
      out.push(sq);
    }
  }
  return out;
}

function leap(board: Board, from: Coord, jumps: readonly Dir[]): Square[] {
  const out: Square[] = [];
  for (const j of jumps) {
    const c = step(from, j);
    if (!isOnBoard(c)) continue;
    const sq = toSquare(c);
    if (board.isEmpty(sq)) out.push(sq);
  }
  return out;
}

function pawnMoves(board: Board, from: Coord): Square[] {
  // White pawns move up the board. No captures: there are no opponent pieces.
  const out: Square[] = [];
  const one = step(from, [0, 1]);
  if (!isOnBoard(one)) return out;
  const oneSq = toSquare(one);
  if (!board.isEmpty(oneSq)) return out;
  out.push(oneSq);
  if (from.rank === 1) {
    const twoSq = toSquare(step(from, [0, 2]));
    if (board.isEmpty(twoSq)) out.push(twoSq);
  }
  return out;
}

const MOVERS: Record<PieceType, (board: Board, from: Coord) => Square[]> = {
  king: (b, f) => leap(b, f, ALL_DIRS),
  queen: (b, f) => slide(b, f, ALL_DIRS),
  rook: (b, f) => slide(b, f, ORTHOGONAL),
  bishop: (b, f) => slide(b, f, DIAGONAL),
  knight: (b, f) => leap(b, f, KNIGHT_JUMPS),
  pawn: pawnMoves,
};

/**
 * Legal target squares for the piece on `square`, sorted a1→h8 for stable
 * output. Returns [] for an empty square.
 */
export function legalMoves(board: Board, square: Square): Square[] {
  const piece = board.at(square);
  if (!piece) return [];
  const moves = MOVERS[piece.type](board, toCoord(square));
  return moves.sort(compareSquares);
}

export function compareSquares(a: Square, b: Square): number {
  const ca = toCoord(a);
  const cb = toCoord(b);
  return ca.rank - cb.rank || ca.file - cb.file;
}
