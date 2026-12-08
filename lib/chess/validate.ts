import { Board, legalMoves } from "./board";
import { isSquare, toCoord } from "./squares";
import type { PieceType, PlacedPiece } from "./types";

/**
 * How many of each piece one side may have. Exactly one queen (the flagship);
 * the rest follow a real chess set (promotion is not a thing here).
 */
export const PIECE_LIMITS: Record<PieceType, { min: number; max: number }> = {
  king: { min: 0, max: 1 },
  queen: { min: 1, max: 1 },
  rook: { min: 0, max: 2 },
  bishop: { min: 0, max: 2 },
  knight: { min: 0, max: 2 },
  pawn: { min: 0, max: 8 },
};

/**
 * Check a set of project pieces. Returns every problem found (empty array =
 * valid), so a content author sees all mistakes in one build.
 */
export function validateBoard(pieces: readonly PlacedPiece[]): string[] {
  const errors: string[] = [];

  // 1. Valid squares
  for (const p of pieces) {
    if (!isSquare(p.square)) {
      errors.push(`"${p.id}": "${p.square}" is not a square (use a1–h8)`);
    }
  }

  // 2. Unique ids and squares
  const seenIds = new Set<string>();
  const seenSquares = new Map<string, string>();
  for (const p of pieces) {
    if (seenIds.has(p.id)) errors.push(`Duplicate piece id "${p.id}"`);
    seenIds.add(p.id);
    const other = seenSquares.get(p.square);
    if (other) errors.push(`"${other}" and "${p.id}" are both on ${p.square}`);
    else seenSquares.set(p.square, p.id);
  }

  // 3. Piece counts (exactly one queen, and so on)
  for (const [type, { min, max }] of Object.entries(PIECE_LIMITS) as [
    PieceType,
    { min: number; max: number },
  ][]) {
    const count = pieces.filter((p) => p.type === type).length;
    if (min === max && count !== min) {
      errors.push(`There must be exactly ${min} ${type} (found ${count})`);
    } else if (count < min) {
      errors.push(`There must be at least ${min} ${type} (found ${count})`);
    } else if (count > max) {
      errors.push(`There can be at most ${max} ${type}${max === 1 ? "" : "s"} (found ${count})`);
    }
  }

  // 4. Pawns can never stand on the first or last rank
  for (const p of pieces) {
    if (p.type === "pawn" && isSquare(p.square)) {
      const { rank } = toCoord(p.square);
      if (rank === 0 || rank === 7) {
        errors.push(`Pawn "${p.id}" cannot stand on ${p.square} (ranks 1 and 8 are illegal)`);
      }
    }
  }

  // The move check only makes sense on a well-formed board.
  if (errors.length > 0) return errors;

  // 5. Every piece has at least one legal move (so hovering it shows something)
  const board = Board.from(pieces);
  for (const p of pieces) {
    if (legalMoves(board, p.square).length === 0) {
      errors.push(`"${p.id}" (${p.type} on ${p.square}) has no legal move: it is boxed in`);
    }
  }

  return errors;
}

export class InvalidBoardError extends Error {
  readonly problems: string[];
  constructor(problems: string[]) {
    super(`Invalid chessboard:\n  - ${problems.join("\n  - ")}`);
    this.name = "InvalidBoardError";
    this.problems = problems;
  }
}

/** Throws `InvalidBoardError` listing every problem, or returns the board. */
export function assertValidBoard(pieces: readonly PlacedPiece[]): Board {
  const problems = validateBoard(pieces);
  if (problems.length > 0) throw new InvalidBoardError(problems);
  return Board.from(pieces);
}
