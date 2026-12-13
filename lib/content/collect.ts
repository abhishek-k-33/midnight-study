import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { assertValidBoard, InvalidBoardError } from "@/lib/chess";
import { lintCaseStudy } from "./casestudy";
import { piecesFromProjects } from "./derive";
import { splitFrontmatter } from "./frontmatter";
import {
  aboutFrontmatterSchema,
  projectFrontmatterSchema,
  readingSchema,
  siteSchema,
  skillsSchema,
  type AboutFrontmatter,
  type ProjectFrontmatter,
  type Reading,
  type Site,
  type Skill,
} from "./schemas";

/**
 * Reading + validating content. Pure Node (no Next, no server-only) so Vitest
 * can run it against fixtures. App code should import from "@/lib/content".
 */

export interface Entry<T> {
  meta: T;
  /** Raw MDX body (rendered later by the page that needs it). */
  body: string;
  /** Path relative to the content root, for error messages. */
  file: string;
  /** File line the body starts on (after the frontmatter), for lint line numbers. */
  line: number;
}

export type Project = Entry<ProjectFrontmatter>;
export type AboutChapter = Entry<AboutFrontmatter>;

export interface Content {
  site: Site;
  projects: Project[];
  about: AboutChapter[];
  skills: Skill[];
  /** The Currently reading book (null when none is passed in). */
  reading: Reading | null;
}

/** Thrown when content is invalid. Lists every problem at once. */
export class ContentError extends Error {
  readonly problems: string[];
  constructor(problems: string[]) {
    super(
      `Invalid content (${problems.length} problem${problems.length === 1 ? "" : "s"}):\n  - ${problems.join("\n  - ")}`,
    );
    this.name = "ContentError";
    this.problems = problems;
  }
}

function issues(error: z.ZodError): string {
  return error.issues.map((i) => `${i.path.length ? i.path.join(".") : "(root)"}: ${i.message}`).join("; ");
}

function readCollection<S extends z.ZodType>(
  root: string,
  folder: string,
  schema: S,
  problems: string[],
): Entry<z.output<S>>[] {
  const dir = path.join(root, folder);
  let names: string[];
  try {
    names = readdirSync(dir)
      .filter((n) => n.endsWith(".mdx"))
      .sort();
  } catch {
    problems.push(`${folder}/: folder is missing`);
    return [];
  }
  const out: Entry<z.output<S>>[] = [];
  for (const name of names) {
    const file = `${folder}/${name}`;
    let split: ReturnType<typeof splitFrontmatter>;
    try {
      split = splitFrontmatter(readFileSync(path.join(dir, name), "utf8"));
    } catch (err) {
      problems.push(`${file}: ${(err as Error).message}`);
      continue;
    }
    const parsed = schema.safeParse(split.data);
    if (!parsed.success) {
      problems.push(`${file}: ${issues(parsed.error)}`);
      continue;
    }
    const meta = parsed.data as z.output<S> & { slug: string };
    const expected = name.replace(/\.mdx$/, "");
    if (meta.slug !== expected) {
      problems.push(`${file}: slug "${meta.slug}" must match the file name "${expected}"`);
    }
    if (split.body.trim().length === 0) {
      problems.push(`${file}: body is empty`);
    }
    out.push({ meta, body: split.body, file, line: split.line });
  }
  return out;
}

function duplicates<T>(items: T[]): T[] {
  const seen = new Set<T>();
  const dups = new Set<T>();
  for (const i of items) (seen.has(i) ? dups : seen).add(i);
  return [...dups];
}

/** Cross-file checks for projects, including the chessboard rules. */
export function checkProjects(projects: Project[], problems: string[]): void {
  for (const d of duplicates(projects.map((p) => p.meta.gameNo))) {
    problems.push(`projects: gameNo ${d} is used more than once`);
  }
  for (const d of duplicates(projects.map((p) => p.meta.slug))) {
    problems.push(`projects: slug "${d}" is used more than once`);
  }
  // Case-study bodies (the chess-book page): checked before rendering, so a
  // mistake names its file and line instead of failing deep inside a render.
  for (const p of projects) {
    // only real case studies get the full book rules (a plain project body may use
    // other components or none); render-time errors still name the file (mdxError)
    if (!p.meta.caseStudy) continue;
    problems.push(...lintCaseStudy(p.body, p.line).map((msg) => `${p.file}: ${msg}`));
  }
  // A project file that failed its own checks is missing from the board, so board errors
  // (e.g. "found 0 queens") would be misleading. Fix the file errors first.
  if (problems.some((p) => p.startsWith("projects/"))) return;
  try {
    assertValidBoard(piecesFromProjects(projects));
  } catch (err) {
    if (err instanceof InvalidBoardError) {
      problems.push(...err.problems.map((p) => `chessboard: ${p}`));
    } else {
      problems.push(`chessboard: ${(err as Error).message}`);
    }
  }
}

export function checkAbout(chapters: AboutChapter[], problems: string[]): void {
  for (const d of duplicates(chapters.map((c) => c.meta.order))) {
    problems.push(`about: order ${d} is used more than once`);
  }
}

export function parseSkills(input: unknown, problems: string[]): Skill[] {
  const parsed = skillsSchema.safeParse(input);
  if (!parsed.success) {
    problems.push(`skills.ts: ${issues(parsed.error)}`);
    return [];
  }
  for (const d of duplicates(parsed.data.map((s) => s.name.toLowerCase()))) {
    problems.push(`skills.ts: skill "${d}" is listed more than once`);
  }
  return parsed.data;
}

export function parseSite(input: unknown, problems: string[]): Site | undefined {
  const parsed = siteSchema.safeParse(input);
  if (!parsed.success) {
    problems.push(`site.ts: ${issues(parsed.error)}`);
    return undefined;
  }
  return parsed.data;
}

export function parseReading(input: unknown, problems: string[]): Reading | null {
  if (input === undefined || input === null) return null;
  const parsed = readingSchema.safeParse(input);
  if (!parsed.success) {
    problems.push(`reading.ts: ${issues(parsed.error)}`);
    return null;
  }
  return parsed.data;
}

/**
 * Load and validate everything. Throws `ContentError` listing all problems.
 * `skills`, `site` and `reading` are passed in because they are TypeScript modules.
 */
export function loadContent(
  root: string,
  raw: { skills: unknown; site: unknown; reading?: unknown },
): Content {
  const problems: string[] = [];
  const projects = readCollection(root, "projects", projectFrontmatterSchema, problems);
  const about = readCollection(root, "about", aboutFrontmatterSchema, problems);
  const skills = parseSkills(raw.skills, problems);
  const site = parseSite(raw.site, problems);
  const reading = parseReading(raw.reading, problems);

  if (projects.length === 0 && !problems.some((p) => p.startsWith("projects/"))) {
    problems.push("projects/: no projects found");
  }
  checkProjects(projects, problems);
  checkAbout(about, problems);

  if (problems.length > 0 || !site) throw new ContentError(problems);

  return {
    site,
    projects: projects.sort((a, b) => a.meta.gameNo - b.meta.gameNo),
    about: about.sort((a, b) => a.meta.order - b.meta.order),
    skills,
    reading,
  };
}
