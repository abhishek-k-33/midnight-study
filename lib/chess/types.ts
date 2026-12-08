/** The six chess piece types. Each one stands for a kind of project. */
export const PIECE_TYPES = ["king", "queen", "rook", "bishop", "knight", "pawn"] as const;
export type PieceType = (typeof PIECE_TYPES)[number];

export const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;
export const RANKS = ["1", "2", "3", "4", "5", "6", "7", "8"] as const;

export type File = (typeof FILES)[number];
export type Rank = (typeof RANKS)[number];

/** Algebraic square name, e.g. "d1". */
export type Square = `${File}${Rank}`;

/** A piece placed on the board. `id` is the project slug it represents. */
export interface PlacedPiece {
  id: string;
  type: PieceType;
  square: Square;
}

/** Zero-based board coordinates: file 0 = "a", rank 0 = "1". */
export interface Coord {
  file: number;
  rank: number;
}
