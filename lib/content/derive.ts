import { Board, legalMoves, PIECE_INFO, type PlacedPiece, type Square } from "@/lib/chess";
import type { Project } from "./collect";
import { formatResult, RESULT_WORDS, type Skill } from "./schemas";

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

/** "1–0 shipped" */
export function resultText(p: Project): string {
  return `${formatResult(p.meta.result)} ${RESULT_WORDS[p.meta.result]}`;
}

/**
 * Screen-reader name of a piece on the board, e.g.
 * "Queen on d1: Visual CI, flagship full-stack project, 1–0 shipped".
 */
export function boardLabel(p: Project): string {
  const info = PIECE_INFO[p.meta.piece];
  const soon = p.meta.caseStudy ? "" : ". Case study coming soon";
  return `${info.name} on ${p.meta.square}: ${p.meta.title}, ${info.role.toLowerCase()}, ${resultText(p)}${soon}`;
}

/** The project after this one in game order (wraps around): the "Next game" link. */
export function nextGame(projects: Project[], slug: string): Project | undefined {
  const open = projects.filter((p) => p.meta.caseStudy);
  const i = open.findIndex((p) => p.meta.slug === slug);
  if (i < 0 || open.length < 2) return undefined;
  return open[(i + 1) % open.length];
}

/**
 * Status in everyday words, for /quick (no chess results there). Derived from
 * the result and the links: a shipped project with an npm package is "Released",
 * one with a live site is "Live", any other shipped one is "Finished".
 */
export function plainStatus(p: Project): "Released" | "Live" | "Finished" | "In progress" | "Archived" {
  if (p.meta.result === "½-½") return "In progress";
  if (p.meta.result === "0-1") return "Archived";
  if (p.meta.links.npm) return "Released";
  if (p.meta.links.live) return "Live";
  return "Finished";
}

/** The sentence /quick shows for a project: the plain one if written, else the summary. */
export function plainSummary(p: Project): string {
  return p.meta.plain ?? p.meta.summary;
}
