import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { reading } from "@/content/reading";
import { site } from "@/content/site";
import { skills } from "@/content/skills";
import { ContentError, loadContent } from "./collect";
import { plainStatus, plainSummary, projectsUsingSkill, queenMoves } from "./derive";
import { splitFrontmatter } from "./frontmatter";
import {
  formatResult,
  projectFrontmatterSchema,
  RESULT_WORDS,
  skillSchema,
  type SkillInput,
} from "./schemas";

const CONTENT = path.join(process.cwd(), "content");

describe("real content in content/", () => {
  it("loads and validates (this is what `next build` runs)", () => {
    const c = loadContent(CONTENT, { skills, site });
    expect(c.projects.length).toBeGreaterThanOrEqual(3);
    expect(c.projects.filter((p) => p.meta.piece === "queen")).toHaveLength(1);
    expect(c.about.map((a) => a.meta.title)).toEqual([
      "Origins",
      "Education",
      "What I've built",
      "What I believe about design",
    ]);
    // sorted by gameNo
    expect(c.projects.map((p) => p.meta.gameNo)).toEqual(
      [...c.projects.map((p) => p.meta.gameNo)].sort((a, b) => a - b),
    );
  });

  it("the shelf: short spine titles and the Currently reading book", () => {
    const c = loadContent(CONTENT, { skills, site, reading });
    expect(c.about.find((a) => a.meta.slug === "design-beliefs")?.meta.short).toBe("On design");
    expect(c.reading?.page).toBeLessThanOrEqual(c.reading?.pages ?? 0);
    expect(c.reading?.placeholder).toBe(false);
    expect(c.reading?.title).toBe("The 48 Laws of Power");
    // without the reading module (older callers), there is simply no book
    expect(loadContent(CONTENT, { skills, site }).reading).toBeNull();
  });

  it("the Queen is Visual CI", () => {
    const c = loadContent(CONTENT, { skills, site });
    const queen = c.projects.find((p) => p.meta.piece === "queen");
    expect(queen?.meta.slug).toBe("visual-ci");
    expect(queenMoves(c.projects).length).toBeGreaterThan(0);
  });

  it("never ships a made-up email address", () => {
    expect(site.email).toBe("abhishekonwork33@gmail.com");
  });

  it("the board holds the four real projects, in game order", () => {
    const c = loadContent(CONTENT, { skills, site });
    expect(c.projects.map((p) => `${p.meta.piece}:${p.meta.slug}`)).toEqual([
      "queen:visual-ci",
      "knight:boardscan",
      "rook:ankur",
      "bishop:miniblogs",
    ]);
  });

  it("every skill level is confirmed (no 'levels to confirm' tag)", () => {
    expect((skills as readonly SkillInput[]).some((s) => s.placeholder)).toBe(false);
  });

  it("computes skill proof from project stacks, including aliases", () => {
    const c = loadContent(CONTENT, { skills, site });
    const pg = c.skills.find((s) => s.name === "PostgreSQL")!;
    // miniblogs lists "Supabase" and "PostgreSQL"; the alias must not count it twice
    expect(projectsUsingSkill(pg, c.projects).map((p) => p.meta.slug)).toEqual(["miniblogs"]);
    const i18n = c.skills.find((s) => s.name === "i18n")!;
    expect(projectsUsingSkill(i18n, c.projects).map((p) => p.meta.slug)).toEqual(["ankur"]);
  });
});

// ---------- fixtures for failing cases ----------

let dirs: string[] = [];
afterEach(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
  dirs = [];
});

interface P {
  slug: string;
  piece?: string;
  square?: string;
  gameNo?: number;
  extra?: string;
  result?: string;
  body?: string;
  file?: string;
}

function projectMdx({
  slug,
  piece = "pawn",
  square = "e2",
  gameNo = 1,
  result = "1-0",
  extra = "",
  body = "Body.",
}: P) {
  return `---
title: ${slug}
slug: ${slug}
opening: Some Opening
piece: ${piece}
square: ${square}
gameNo: ${gameNo}
result: ${result}
year: 2025
role: Developer
stack: [TypeScript]
summary: A summary that is long enough to pass the schema.
${extra}---

${body}
`;
}

const ABOUT = `---
title: Origins
slug: origins
order: 1
spine: oxblood
summary: Where it started.
---

Text.
`;

function fixture(projects: P[], about = ABOUT): string {
  const root = mkdtempSync(path.join(tmpdir(), "ms-content-"));
  dirs.push(root);
  mkdirSync(path.join(root, "projects"));
  mkdirSync(path.join(root, "about"));
  for (const pr of projects) {
    writeFileSync(path.join(root, "projects", `${pr.file ?? pr.slug}.mdx`), projectMdx(pr));
  }
  writeFileSync(path.join(root, "about", "origins.mdx"), about);
  return root;
}

const VALID: P[] = [
  { slug: "flagship", piece: "queen", square: "d1", gameNo: 1 },
  { slug: "tool", piece: "pawn", square: "e2", gameNo: 2 },
];

function problemsFor(
  root: string,
  raw: { skills: unknown; site: unknown; reading?: unknown } = { skills, site },
): string[] {
  try {
    loadContent(root, raw);
  } catch (err) {
    expect(err).toBeInstanceOf(ContentError);
    return (err as ContentError).problems;
  }
  throw new Error("expected loadContent to throw");
}

describe("loadContent rejects bad content", () => {
  it("accepts the minimal valid fixture", () => {
    expect(loadContent(fixture(VALID), { skills, site }).projects).toHaveLength(2);
  });

  it("unknown piece type", () => {
    const errs = problemsFor(fixture([...VALID, { slug: "x", piece: "dragon", square: "h3", gameNo: 3 }]));
    expect(errs.join()).toMatch(/projects\/x\.mdx: piece/);
  });

  it("invalid square", () => {
    const errs = problemsFor(fixture([...VALID, { slug: "x", square: "j9", gameNo: 3 }]));
    expect(errs.join()).toMatch(/square: must be a board square/);
  });

  it("result written with a wrong character", () => {
    const errs = problemsFor(fixture([...VALID, { slug: "x", square: "h3", gameNo: 3, result: "1/2-1/2" }]));
    expect(errs.join()).toMatch(/result/);
  });

  it("unknown frontmatter key (typo)", () => {
    const errs = problemsFor(
      fixture([...VALID, { slug: "x", square: "h3", gameNo: 3, extra: "sumary: oops\n" }]),
    );
    expect(errs.join()).toMatch(/sumary/);
  });

  it("slug does not match file name", () => {
    const errs = problemsFor(fixture([...VALID, { slug: "x", square: "h3", gameNo: 3, file: "other" }]));
    expect(errs.join()).toMatch(/must match the file name "other"/);
  });

  it("duplicate gameNo", () => {
    const errs = problemsFor(fixture([...VALID, { slug: "x", square: "h3", gameNo: 2 }]));
    expect(errs.join()).toMatch(/gameNo 2 is used more than once/);
  });

  it("two pieces on one square", () => {
    const errs = problemsFor(fixture([...VALID, { slug: "x", square: "e2", gameNo: 3 }]));
    expect(errs.join()).toMatch(/chessboard: .*both on e2/);
  });

  it("no queen", () => {
    const errs = problemsFor(fixture([{ slug: "tool", square: "e2", gameNo: 1 }]));
    expect(errs.join()).toMatch(/chessboard: There must be exactly 1 queen/);
  });

  it("a piece with no legal move", () => {
    const errs = problemsFor(
      fixture([
        { slug: "q", piece: "queen", square: "d1", gameNo: 1 },
        { slug: "low", square: "e2", gameNo: 2 },
        { slug: "high", square: "e3", gameNo: 3 },
      ]),
    );
    expect(errs.join()).toMatch(/"low" \(pawn on e2\) has no legal move/);
  });

  it("missing frontmatter", () => {
    const root = fixture(VALID);
    writeFileSync(path.join(root, "projects", "broken.mdx"), "# no frontmatter\n");
    expect(problemsFor(root).join()).toMatch(/broken\.mdx: missing YAML frontmatter/);
  });

  it("empty body", () => {
    const errs = problemsFor(fixture([...VALID, { slug: "x", square: "h3", gameNo: 3, body: "" }]));
    expect(errs.join()).toMatch(/x\.mdx: body is empty/);
  });

  it("bad about chapter", () => {
    const errs = problemsFor(fixture(VALID, ABOUT.replace("spine: oxblood", "spine: purple")));
    expect(errs.join()).toMatch(/about\/origins\.mdx: spine/);
  });

  it("a spine title too long for a spine", () => {
    const errs = problemsFor(
      fixture(VALID, ABOUT.replace("spine: oxblood", "spine: oxblood\nshort: A title far too long for it")),
    );
    expect(errs.join()).toMatch(/about\/origins\.mdx: short/);
  });

  it("an About slug the bookshelf uses itself", () => {
    for (const bad of ["reading", "sbr", "title", "origins-title"]) {
      const root = fixture(VALID);
      writeFileSync(
        path.join(root, "about", `${bad}.mdx`),
        ABOUT.replace("slug: origins", `slug: ${bad}`).replace("order: 1", "order: 2"),
      );
      expect(problemsFor(root).join()).toMatch(new RegExp(`about/${bad}\\.mdx: slug.*reserved`));
    }
  });

  it("bad Currently reading: past the last page, missing author", () => {
    const errs = problemsFor(fixture(VALID), {
      skills,
      site,
      reading: { title: "A book", page: 400, pages: 380, note: "So far so good." },
    });
    expect(errs.join()).toMatch(/reading\.ts: .*author/);
    const errs2 = problemsFor(fixture(VALID), { skills, site, reading: { ...reading, page: 400 } });
    expect(errs2.join()).toMatch(/reading\.ts: page: page must not be past the last page/);
  });

  it("bad skills: unknown level and duplicates", () => {
    const errs = problemsFor(fixture(VALID), {
      skills: [
        { name: "React", level: "N1", group: "Frontend" },
        { name: "Go", level: "A1", group: "Languages" },
      ],
      site,
    });
    expect(errs.join()).toMatch(/skills\.ts: 0\.level/);
    const dup = problemsFor(fixture(VALID), {
      skills: [
        { name: "Go", level: "A1", group: "Languages" },
        { name: "go", level: "A2", group: "Languages" },
      ],
      site,
    });
    expect(dup.join()).toMatch(/listed more than once/);
  });

  it("bad site config (invalid email)", () => {
    const errs = problemsFor(fixture(VALID), { skills, site: { ...site, email: "not-an-email" } });
    expect(errs.join()).toMatch(/site\.ts: email/);
  });

  it("a broken project file does not add misleading board errors", () => {
    const errs = problemsFor(fixture([{ slug: "q", piece: "queen", square: "z9", gameNo: 1 }]));
    expect(errs.join()).toMatch(/square/);
    expect(errs.join()).not.toMatch(/chessboard/);
  });

  it("collects many problems in one run", () => {
    const errs = problemsFor(
      fixture([
        { slug: "a", piece: "queen", square: "d1", gameNo: 1 },
        { slug: "b", piece: "queen", square: "d2", gameNo: 1 },
      ]),
    );
    expect(errs.length).toBeGreaterThanOrEqual(2);
  });
});

describe("schemas and helpers", () => {
  it("only caseStudy: true projects get the case-study lint, with file line numbers", () => {
    // a plain project body may use capitalised tags (not a case study): not linted
    const plain = { slug: "tool", piece: "pawn", square: "e2", gameNo: 2, body: "Uses <Chart /> here." };
    expect(() => loadContent(fixture([VALID[0], plain]), { skills, site })).not.toThrow();
    // a case study with a bad mark: 14 frontmatter lines + a blank line, so the body starts on 16
    const cs = {
      ...plain,
      extra: "caseStudy: true\n",
      body: '<Move n="1" mark="!!!" title="t" position="e2" caption="c">\n\nx\n\n</Move>',
    };
    const errs = problemsFor(fixture([VALID[0], cs]));
    expect(errs[0]).toMatch(/^projects\/tool\.mdx: line 16: <Move> mark:/);
  });

  it("splitFrontmatter rejects non-mapping YAML", () => {
    expect(() => splitFrontmatter("---\n- a\n- b\n---\nbody")).toThrow(/mapping/);
    expect(() => splitFrontmatter("---\nkey: [unclosed\n---\nbody")).toThrow(/invalid YAML/);
  });

  it("project schema applies defaults", () => {
    const parsed = projectFrontmatterSchema.parse({
      title: "T",
      slug: "t",
      opening: "O",
      piece: "rook",
      square: "a1",
      gameNo: 1,
      result: "0-1",
      year: 2024,
      role: "Dev",
      stack: ["Go"],
      summary: "Long enough summary text here.",
    });
    expect(parsed.links).toEqual({});
    expect(parsed.caseStudy).toBe(false);
    expect(parsed.placeholder).toBe(false);
    expect(parsed.plain).toBeUndefined();
  });

  it("project `plain` is optional and kept short", () => {
    const base = {
      title: "T",
      slug: "t",
      opening: "O",
      piece: "rook",
      square: "a1",
      gameNo: 1,
      result: "1-0",
      year: 2024,
      role: "Dev",
      stack: ["Go"],
      summary: "Long enough summary text here.",
    };
    expect(
      projectFrontmatterSchema.safeParse({ ...base, plain: "A short, everyday sentence." }).success,
    ).toBe(true);
    expect(projectFrontmatterSchema.safeParse({ ...base, plain: "Too short" }).success).toBe(false);
    expect(projectFrontmatterSchema.safeParse({ ...base, plain: "x".repeat(161) }).success).toBe(false);
  });

  it('real projects have a plain sentence for "/" with no chess or tech jargon', () => {
    const c = loadContent(CONTENT, { skills, site });
    for (const p of c.projects) {
      expect(plainSummary(p)).toBe(p.meta.plain);
      expect(p.meta.plain).not.toMatch(/queen|gambit|opening|FEN|Stockfish|CNN|row-level|\bCI\b/);
    }
    expect(c.projects.map((p) => [p.meta.slug, plainStatus(p)])).toEqual(
      expect.arrayContaining([
        ["visual-ci", "Released"],
        ["miniblogs", "Live"],
        ["boardscan", "In progress"],
      ]),
    );
  });

  it("rejects bad link URLs and non-integer gameNo", () => {
    const base = {
      title: "T",
      slug: "t",
      opening: "O",
      piece: "rook",
      square: "a1",
      result: "1-0",
      year: 2024,
      role: "Dev",
      stack: ["Go"],
      summary: "Long enough summary text here.",
    };
    expect(projectFrontmatterSchema.safeParse({ ...base, gameNo: 1.5 }).success).toBe(false);
    expect(projectFrontmatterSchema.safeParse({ ...base, gameNo: 1, links: { repo: "nope" } }).success).toBe(
      false,
    );
  });

  it("links must be http(s), never javascript: or data:", () => {
    const base = {
      title: "T",
      slug: "t",
      opening: "O",
      piece: "rook",
      square: "a1",
      gameNo: 1,
      result: "1-0",
      year: 2024,
      role: "Dev",
      stack: ["Go"],
      summary: "Long enough summary text here.",
    };
    for (const bad of ["javascript:alert(1)", "data:text/html,x", "ftp://x.org"]) {
      expect(projectFrontmatterSchema.safeParse({ ...base, links: { live: bad } }).success).toBe(false);
    }
    expect(projectFrontmatterSchema.safeParse({ ...base, links: { live: "https://x.org" } }).success).toBe(
      true,
    );
  });

  it("site rejects off-site résumé paths and non-http profile links", () => {
    expect(
      problemsFor(fixture(VALID), { skills, site: { ...site, resumeUrl: "//evil.com/cv.pdf" } }).join(),
    ).toMatch(/resumeUrl/);
    expect(
      problemsFor(fixture(VALID), { skills, site: { ...site, github: "javascript:alert(1)" } }).join(),
    ).toMatch(/github/);
    expect(() =>
      loadContent(fixture(VALID), { skills, site: { ...site, resumeUrl: "/resume.pdf" } }),
    ).not.toThrow();
  });

  it("splitFrontmatter handles a BOM and an empty block", () => {
    expect(splitFrontmatter("\uFEFF---\ntitle: x\n---\nbody")).toEqual({
      data: { title: "x" },
      body: "body",
      line: 4,
    });
    expect(splitFrontmatter("---\n---\nbody")).toEqual({ data: {}, body: "body", line: 3 });
  });

  it("skill levels are CEFR only (no JLPT)", () => {
    expect(skillSchema.safeParse({ name: "Japanese", level: "N3", group: "Languages" }).success).toBe(false);
    expect(skillSchema.safeParse({ name: "Japanese", level: "B1", group: "Languages" }).success).toBe(true);
  });

  it("formats results with an en dash (internal only)", () => {
    expect(formatResult("1-0")).toBe("1–0");
    expect(formatResult("½-½")).toBe("½–½");
  });

  it("shows results as plain, capitalised status words", () => {
    expect(RESULT_WORDS).toEqual({ "1-0": "Shipped", "½-½": "In progress", "0-1": "Archived" });
  });
});
