import { FILES, RANKS, type Coord, type Square } from "./types";

const SQUARE_RE = /^[a-h][1-8]$/;

export function isSquare(value: string): value is Square {
  return SQUARE_RE.test(value);
}

export function toCoord(square: Square): Coord {
  return {
    file: square.charCodeAt(0) - 97,
    rank: Number(square[1]) - 1,
  };
}

export function isOnBoard({ file, rank }: Coord): boolean {
  return file >= 0 && file < 8 && rank >= 0 && rank < 8;
}

export function toSquare(coord: Coord): Square {
  if (!isOnBoard(coord)) {
    throw new RangeError(`Coordinate off the board: ${coord.file},${coord.rank}`);
  }
  return `${FILES[coord.file]}${RANKS[coord.rank]}` as Square;
}

/** Light or dark square. a1 is dark, as on a real board. */
export function squareColour(square: Square): "light" | "dark" {
  const { file, rank } = toCoord(square);
  return (file + rank) % 2 === 0 ? "dark" : "light";
}

/** All 64 squares, rank 8 first (top of the board from White's side), a→h within a rank. */
export function allSquaresTopDown(): Square[] {
  const out: Square[] = [];
  for (let r = 7; r >= 0; r--) {
    for (let f = 0; f < 8; f++) out.push(toSquare({ file: f, rank: r }));
  }
  return out;
}
