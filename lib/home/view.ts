import type { AboutChapter, Project } from "@/lib/content/collect";
import type { Level } from "@/lib/content/levels";
import type { Site, Skill } from "@/lib/content/schemas";

/** What the home page ("/") makes of the shared content. Pure, no React. */

/** "Full-stack developer, design-first" → "full-stack developer, design-first." (it follows the name). */
export const roleLine = (role: string) =>
  `${role.charAt(0).toLowerCase()}${role.slice(1).replace(/\.$/, "")}.`;

export interface Phrase {
  text: string;
  strong: boolean;
}

/**
 * The statement as one plain sentence with its key words marked. In the Study the
 * tech names are paper labels with only spaces between them; here a run of them
 * becomes a written list: "React, Next.js and Postgres".
 */
export function statementPhrases(parts: Site["statement"]): Phrase[] {
  const out: Phrase[] = [];
  const plain = (text: string) => {
    const last = out.at(-1);
    if (last && !last.strong) last.text += text;
    else out.push({ text, strong: false });
  };
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (part.kind === "key") out.push({ text: part.text, strong: true });
    else if (part.kind === "text") plain(part.text);
    else {
      const run = [part.text];
      while (parts[i + 1]?.kind === "text" && !parts[i + 1].text.trim() && parts[i + 2]?.kind === "tech") {
        run.push(parts[i + 2].text);
        i += 2;
      }
      const last = run.pop()!;
      plain(run.length ? `${run.join(", ")} and ${last}` : last);
    }
  }
  return out;
}

export interface CardLink {
  label: string;
  href: string;
  external: boolean;
}

/**
 * A project card's links: one main action, then the quiet ones. The case study
 * comes first; without one, the live site does.
 */
export function cardLinks({ meta }: Project): { main: CardLink | null; more: CardLink[] } {
  const { live, repo } = meta.links;
  const main: CardLink | null = meta.caseStudy
    ? { label: "Read the case study", href: `/work/${meta.slug}`, external: false }
    : live
      ? { label: "Visit the site", href: live, external: true }
      : null;
  const more: CardLink[] = [];
  if (live && main?.href !== live) more.push({ label: "Live demo", href: live, external: true });
  if (repo) more.push({ label: "Code", href: repo, external: true });
  return { main, more };
}

/** The five plain rungs, strongest first (SPEC §4.7). `dots` out of five. */
export const RUNGS = [
  { word: "Expert", dots: 5, levels: ["Native"] },
  { word: "Advanced", dots: 4, levels: ["C2", "C1"] },
  { word: "Confident", dots: 3, levels: ["B2"] },
  { word: "Comfortable", dots: 2, levels: ["B1"] },
  { word: "Learning", dots: 1, levels: ["A2", "A1"] },
] as const satisfies readonly { word: string; dots: number; levels: readonly Level[] }[];

/** Skills by rung, in content order inside each one; empty rungs are left out. */
export function skillRungs(skills: Skill[]) {
  return RUNGS.map(({ word, dots, levels }) => ({
    word,
    dots,
    skills: skills.filter((s) => (levels as readonly Level[]).includes(s.level)),
  })).filter((r) => r.skills.length > 0);
}

/** Chapters on the book's left page, in reading order; every other chapter goes on the right one. */
const LEFT_PAGE = ["origins", "design-beliefs"];

/** The About chapters as two pages, numbered in reading order (the shelf has its own order). */
export function bookPages(about: AboutChapter[]) {
  const left = LEFT_PAGE.flatMap((slug) => about.filter((c) => c.meta.slug === slug));
  const right = about.filter((c) => !LEFT_PAGE.includes(c.meta.slug));
  const number = (chapters: AboutChapter[], from: number) =>
    chapters.map((chapter, i) => ({ chapter, n: from + i }));
  return { left: number(left, 1), right: number(right, left.length + 1) };
}

/** Progress through the book, 0–100, for the "Reading now" bar. */
export const readPercent = (page: number, pages: number) => Math.min(100, Math.max(0, (page / pages) * 100));
