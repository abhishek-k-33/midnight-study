import { compareSquares } from "./board";
import { isSquare, toCoord, toSquare } from "./squares";
import type { PieceType, PlacedPiece, Square } from "./types";

const LETTERS: Record<string, PieceType> = {
  K: "king",
  Q: "queen",
  R: "rook",
  B: "bishop",
  N: "knight",
  "": "pawn",
};

const TOKEN_RE = /^([KQRBN]?)([a-z]\d+)$/;

/**
 * A diagram position in short algebraic form: piece letter + square, pawns by
 * square alone, separated by spaces ("Qd1 Ra1 Nf3 e4 c4"). Used by case-study
 * diagrams. Throws a plain-words error naming the bad token.
 */
export function parsePosition(text: string): PlacedPiece[] {
  const tokens = text.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) throw new Error("position is empty");
  const seen = new Set<string>();
  return tokens.map((token) => {
    const m = TOKEN_RE.exec(token);
    if (!m || !isSquare(m[2])) {
      throw new Error(`"${token}" is not a piece on a square (write it like "Qd1", or "e4" for a pawn)`);
    }
    const square = m[2] as Square;
    if (seen.has(square)) throw new Error(`two pieces on ${square}`);
    seen.add(square);
    const type = LETTERS[m[1]];
    return { id: `${type}-${square}`, type, square };
  });
}

/** Keys the board grid understands (WAI-ARIA grid pattern). */
export type GridKey = "ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight" | "Home" | "End";

/**
 * Next square for a key press, seen from White's side (rank 8 at the top).
 * Stops at the edges. Home / End: start / end of the rank; with Ctrl: a8 / h1
 * (the first and last cell of the grid).
 */
export function stepSquare(square: Square, key: GridKey, ctrl = false): Square {
  const { file, rank } = toCoord(square);
  switch (key) {
    case "ArrowUp":
      return toSquare({ file, rank: Math.min(7, rank + 1) });
    case "ArrowDown":
      return toSquare({ file, rank: Math.max(0, rank - 1) });
    case "ArrowLeft":
      return toSquare({ file: Math.max(0, file - 1), rank });
    case "ArrowRight":
      return toSquare({ file: Math.min(7, file + 1), rank });
    case "Home":
      return ctrl ? "a8" : toSquare({ file: 0, rank });
    case "End":
      return ctrl ? "h1" : toSquare({ file: 7, rank });
  }
}

/** Chebyshev distance: the legal-move dots appear in rings outward from the piece (§5.8). */
export function ring(from: Square, to: Square): number {
  const a = toCoord(from);
  const b = toCoord(to);
  return Math.max(Math.abs(a.file - b.file), Math.abs(a.rank - b.rank));
}

/**
 * Where a piece moves when its case study is opened without a chosen square:
 * the legal move nearest the centre of the board (a natural "developing" move),
 * ties broken a1 → h8. null when the piece cannot move.
 */
export function pickTarget(moves: readonly Square[]): Square | null {
  if (moves.length === 0) return null;
  const score = (s: Square) => {
    const { file, rank } = toCoord(s);
    return Math.abs(file - 3.5) + Math.abs(rank - 3.5);
  };
  return [...moves].sort((a, b) => score(a) - score(b) || compareSquares(a, b))[0];
}
