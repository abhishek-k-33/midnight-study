import type { PieceType } from "./types";

/** What each piece means on the project board (from PORTFOLIO_BRIEF.md). */
export const PIECE_INFO: Record<PieceType, { name: string; role: string; letter: string }> = {
  king: { name: "King", role: "Core project", letter: "K" },
  queen: { name: "Queen", role: "Flagship full-stack project", letter: "Q" },
  rook: { name: "Rook", role: "Backend or systems project", letter: "R" },
  bishop: { name: "Bishop", role: "Design-led project", letter: "B" },
  knight: { name: "Knight", role: "Creative or experimental work", letter: "N" },
  pawn: { name: "Pawn", role: "Small tool or experiment", letter: "" },
};

/** Screen-reader label, e.g. "Queen: Pixel Sentinel, flagship full-stack project. Square d1." */
export function pieceLabel(type: PieceType, title: string, square: string): string {
  const info = PIECE_INFO[type];
  return `${info.name}: ${title}, ${info.role.toLowerCase()}. Square ${square}.`;
}
