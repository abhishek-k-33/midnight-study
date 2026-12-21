import type { PieceType } from "./types";

/**
 * What each piece means on the project board (from PORTFOLIO_BRIEF.md).
 * `name` and `letter` are chess terms for internal use (tests, notation); the site
 * shows only the plain words: `role` (long), `tag` (labels, pills) and `short` (list rows).
 */
export const PIECE_INFO: Record<
  PieceType,
  { name: string; role: string; tag: string; short: string; letter: string }
> = {
  king: { name: "King", role: "Core project", tag: "Core project", short: "Core", letter: "K" },
  queen: {
    name: "Queen",
    role: "Flagship full-stack project",
    tag: "Flagship project",
    short: "Flagship",
    letter: "Q",
  },
  rook: {
    name: "Rook",
    role: "Backend or systems project",
    tag: "Systems project",
    short: "Systems",
    letter: "R",
  },
  bishop: { name: "Bishop", role: "Design-led project", tag: "Design project", short: "Design", letter: "B" },
  knight: {
    name: "Knight",
    role: "Creative or experimental work",
    tag: "Experiment",
    short: "Experiment",
    letter: "N",
  },
  pawn: {
    name: "Pawn",
    role: "Small tool or experiment",
    tag: "Small tool",
    short: "Small tool",
    letter: "",
  },
};

/** Screen-reader label, e.g. "Queen: Pixel Sentinel, flagship full-stack project. Square d1." */
export function pieceLabel(type: PieceType, title: string, square: string): string {
  const info = PIECE_INFO[type];
  return `${info.name}: ${title}, ${info.role.toLowerCase()}. Square ${square}.`;
}
