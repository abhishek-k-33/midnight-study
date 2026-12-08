import { Board, legalMoves, type PlacedPiece, type Square } from "@/lib/chess";
import type { Project } from "./collect";
import type { Skill } from "./schemas";

/** Board pieces from project frontmatter. */
export function piecesFromProjects(projects: Project[]): PlacedPiece[] {
  return projects.map((p) => ({ id: p.meta.slug, type: p.meta.piece, square: p.meta.square as Square }));
}

export function boardFromProjects(projects: Project[]): Board {
  return Board.from(piecesFromProjects(projects));
}

export function queenMoves(projects: Project[]): Square[] {
  const queen = projects.find((p) => p.meta.piece === "queen");
  if (!queen) return [];
  return legalMoves(boardFromProjects(projects), queen.meta.square as Square);
}

const norm = (s: string) => s.trim().toLowerCase();

/** Projects whose `stack` mentions this skill (by name or alias): the flashcard "proof". */
export function projectsUsingSkill(skill: Skill, projects: Project[]): Project[] {
  const names = new Set([skill.name, ...skill.aliases].map(norm));
  return projects.filter((p) => p.meta.stack.some((s) => names.has(norm(s))));
}
