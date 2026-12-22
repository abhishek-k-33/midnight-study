import { z } from "zod";
import { PIECE_TYPES } from "@/lib/chess/types";

/**
 * Content schemas. Pure (no fs, no server-only) so tests can import them.
 * Every schema is strict: an unknown key is almost always a typo.
 */

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "use lowercase-kebab-case (a-z, 0-9, -)");

const square = z.string().regex(/^[a-h][1-8]$/, 'must be a board square like "d1"');

/**
 * Project status as stored in frontmatter, kept in chess notation internally
 * ("1-0" shipped, "½-½" in progress, "0-1" archived). Never shown: the site shows
 * RESULT_WORDS ("Shipped" / "In progress" / "Archived").
 */
export const RESULTS = ["1-0", "½-½", "0-1"] as const;
export type Result = (typeof RESULTS)[number];

export const projectLinksSchema = z.strictObject({
  live: z.httpUrl().optional(),
  repo: z.httpUrl().optional(),
  npm: z.httpUrl().optional(),
  docs: z.httpUrl().optional(),
});

export const projectFrontmatterSchema = z.strictObject({
  /** Real project name, shown first. */
  title: z.string().min(1).max(60),
  /** URL id for /work/[slug]; must match the file name. */
  slug,
  /** Chess opening name ("The Sicilian Defence"). Internal flavour only: not shown on the site. */
  opening: z.string().min(1).max(60),
  piece: z.enum(PIECE_TYPES),
  square,
  /** Project number: list order, case-study order and the page number. Unique across projects. */
  gameNo: z.int().positive(),
  /** Status: 1-0 shipped, ½-½ in progress, 0-1 archived (with lessons). Shown as RESULT_WORDS. */
  result: z.enum(RESULTS),
  /** Year the project was built / shipped. */
  year: z.int().min(2000).max(2100),
  /** Tech names. Skill cards compute their "proof" from this. */
  stack: z.array(z.string().min(1)).min(1).max(12),
  /** One plain sentence for lists and the summary box. No chess jargon. */
  summary: z.string().min(20).max(220),
  /**
   * Optional: one everyday-words sentence for /quick (what it does, who it helps),
   * for readers who are not technical. No tech jargon, no chess. Falls back to `summary`.
   */
  plain: z.string().min(20).max(160).optional(),
  /** Abhishek's role, plain words. */
  role: z.string().min(1).max(80),
  links: projectLinksSchema.default({}),
  /** Whether /work/[slug] has a real case study yet ("Coming soon" piece otherwise). */
  caseStudy: z.boolean().default(false),
  /** Marks example content that must be replaced before launch. */
  placeholder: z.boolean().default(false),
});
export type ProjectFrontmatter = z.infer<typeof projectFrontmatterSchema>;

export const SPINES = ["oxblood", "teal", "cream", "night"] as const;

/**
 * About slugs the bookshelf uses itself: "reading" and "sbr" are the other
 * books on the shelf, and each book's dialog is `book-<slug>` with its title
 * `book-<slug>-title`, so "title" and any slug ending in "-title" could
 * collide with those ids. (Case-study pages use `game-<slug>-…`, see game-ids.ts.)
 */
export const RESERVED_ABOUT_SLUGS = ["reading", "sbr", "title"] as const;
const aboutSlug = slug.refine(
  (s) => !(RESERVED_ABOUT_SLUGS as readonly string[]).includes(s) && !s.endsWith("-title"),
  'is reserved by the bookshelf ("reading", "sbr", "title", or ending in "-title")',
);

export const aboutFrontmatterSchema = z.strictObject({
  title: z.string().min(1).max(60),
  slug: aboutSlug,
  /** Shelf order, 1 = leftmost. Unique. */
  order: z.int().positive(),
  /** Spine colour on the bookshelf. */
  spine: z.enum(SPINES),
  /**
   * Short title lettered on the spine (it runs top to bottom in a narrow book).
   * Defaults to `title`; set it when the title is longer than ~16 characters.
   */
  short: z.string().min(1).max(16).optional(),
  /** One line for the spine tooltip and /quick. */
  summary: z.string().min(1).max(160),
  /**
   * Optional: an everyday-words version of the chapter text for /quick, for readers
   * who are not technical. Replaces the MDX body there only (the room keeps the body).
   * Blank lines start new paragraphs.
   */
  plain: z.string().min(20).max(800).optional(),
  placeholder: z.boolean().default(false),
});
export type AboutFrontmatter = z.infer<typeof aboutFrontmatterSchema>;

/**
 * The "Currently reading" book on the shelf (DESIGN.md §5.10, §5.17).
 * The file in content/reading.ts is the fallback when there is no live reading log.
 */
export const readingSchema = z
  .strictObject({
    title: z.string().min(1).max(80),
    author: z.string().min(1).max(60),
    /** Page reached; `pages` is the book's length. */
    page: z.int().nonnegative(),
    pages: z.int().positive(),
    /** One or two plain sentences: what I think so far. */
    note: z.string().min(1).max(240),
    placeholder: z.boolean().default(false),
  })
  .refine((r) => r.page <= r.pages, { message: "page must not be past the last page", path: ["page"] });
export type Reading = z.infer<typeof readingSchema>;
export type ReadingInput = z.input<typeof readingSchema>;

import { LEVELS } from "./levels";
export { LEVELS, LEVEL_WORDS, PLAIN_LEVEL_WORDS, type Level } from "./levels";

export const SKILL_GROUPS = ["Languages", "Frontend & design", "AI & vision", "Backend & tools"] as const;

export const skillSchema = z.strictObject({
  name: z.string().min(1).max(40),
  level: z.enum(LEVELS),
  group: z.enum(SKILL_GROUPS),
  /** Extra names that count as this skill in project stacks, e.g. "Postgres" for PostgreSQL. */
  aliases: z.array(z.string().min(1)).default([]),
  placeholder: z.boolean().default(false),
});
export const skillsSchema = z.array(skillSchema).min(1);
export type Skill = z.infer<typeof skillSchema>;
export type SkillInput = z.input<typeof skillSchema>;

export const siteSchema = z.strictObject({
  name: z.string().min(1),
  monogram: z.string().min(1).max(3),
  role: z.string().min(1),
  headline: z.strictObject({ statement: z.string().min(1), followUp: z.string().min(1) }),
  subline: z.string().min(1),
  /** Statement sentence, split into parts so key words / tech can be styled. */
  statement: z
    .array(
      z.discriminatedUnion("kind", [
        z.strictObject({ kind: z.literal("text"), text: z.string() }),
        z.strictObject({
          kind: z.literal("key"),
          text: z.string().min(1),
          icon: z.enum(["listen", "design", "build", "ship"]),
        }),
        z.strictObject({ kind: z.literal("tech"), text: z.string().min(1) }),
      ]),
    )
    .min(1),
  email: z.email(),
  /** null until the real PDF exists in /public. */
  resumeUrl: z
    .string()
    .regex(/^\/(?!\/)[\w\-./]+\.pdf$/, 'must be a site path to a PDF, like "/resume.pdf"')
    .nullable(),
  github: z.httpUrl(),
  /** null until Abhishek supplies it. */
  linkedin: z.httpUrl().nullable(),
  /** null until Abhishek supplies it. */
  leetcode: z.httpUrl().nullable(),
  placeholder: z.strictObject({ email: z.boolean(), resume: z.boolean() }),
});
export type Site = z.infer<typeof siteSchema>;
export type SiteInput = z.input<typeof siteSchema>;

/** The stored result with an en dash ("1–0"). Internal (tests, admin); not shown to visitors. */
export function formatResult(result: Result): string {
  return result.replace("-", "–");
}

/** The status as visitors see it (chips, labels, share titles). */
export const RESULT_WORDS: Record<Result, string> = {
  "1-0": "Shipped",
  "½-½": "In progress",
  "0-1": "Archived",
};
