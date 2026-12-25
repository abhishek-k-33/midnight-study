import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { reading } from "@/content/reading";
import { howNotes, howSteps } from "@/content/how-i-work";
import { site } from "@/content/site";
import { skills } from "@/content/skills";
import { loadContent } from "@/lib/content/collect";
import { LEVELS } from "@/lib/content/levels";
import { coverSchema, plateSchema, projectFrontmatterSchema, siteSchema } from "@/lib/content/schemas";
import { DOOR_CROP, DOOR_SIZES } from "./door";
import { RUNGS, bookPages, cardLinks, readPercent, roleLine, skillRungs, statementPhrases } from "./view";

const root = process.cwd();
const content = loadContent(path.join(root, "content"), { skills, site, reading });
const project = (slug: string) => content.projects.find((p) => p.meta.slug === slug)!;

describe("first screen", () => {
  it("writes the role as the second half of the name line", () => {
    expect(roleLine(content.site.role)).toBe("full-stack developer, design-first.");
    expect(roleLine("Designer.")).toBe("designer.");
  });
  it("reads the statement as one plain sentence, key words marked", () => {
    const phrases = statementPhrases(content.site.statement);
    expect(phrases.map((p) => p.text).join("")).toBe(
      "I listen first, design what you need, build it end to end with React, Next.js and Postgres, and ship it to real people.",
    );
    expect(phrases.filter((p) => p.strong).map((p) => p.text)).toEqual(["listen", "design", "build", "ship"]);
  });
  it("lists one or two tech names without stray commas", () => {
    const text = (names: string[]) =>
      statementPhrases(
        names.flatMap((n, i) => [
          ...(i ? [{ kind: "text" as const, text: " " }] : []),
          { kind: "tech" as const, text: n },
        ]),
      )
        .map((p) => p.text)
        .join("");
    expect(text(["React"])).toBe("React");
    expect(text(["React", "Postgres"])).toBe("React and Postgres");
  });
  it("shows the degree line the owner chose, and the site needs one", () => {
    expect(content.site.degree).toBe("B.Tech CSE · VIT · 2024–2028");
    expect(siteSchema.safeParse({ ...site, degree: "" }).success).toBe(false);
  });
});

describe("project cards", () => {
  it("lead with the case study, or the live site when there is none", () => {
    const vci = cardLinks(project("visual-ci"));
    expect(vci.main).toEqual({ label: "Read the case study", href: "/work/visual-ci", external: false });
    expect(vci.more.map((l) => l.label)).toEqual(["Live demo", "Code"]);
    const mini = cardLinks({
      ...project("miniblogs"),
      meta: { ...project("miniblogs").meta, caseStudy: false },
    });
    expect(mini.main).toMatchObject({ label: "Visit the site", external: true });
    expect(mini.more.map((l) => l.label)).toEqual(["Code"]);
  });
  it("every project has a picture that exists, or a plate", () => {
    for (const { meta } of content.projects) {
      expect(!!meta.cover || !!meta.plate, meta.slug).toBe(true);
      if (meta.cover)
        expect(existsSync(path.join(root, "public", meta.cover.src)), meta.cover.src).toBe(true);
    }
  });
  it("plates only say what the project's own text says", () => {
    const board = project("boardscan");
    const plate = board.meta.plate;
    if (plate?.kind !== "number") throw new Error("BoardScan has a number plate");
    expect(board.body).toContain(`${plate.value}%`);
    expect(board.body).toContain(plate.facts[0].value);
    const langs = project("ankur").meta.plate;
    if (langs?.kind !== "languages") throw new Error("Ankur has a language plate");
    for (const l of langs.items) expect(project("ankur").meta.plain).toContain(l.english);
  });
  it("rejects a cover outside /work or without alt text, and an unknown plate", () => {
    const cover = project("miniblogs").meta.cover!;
    expect(coverSchema.safeParse(cover).success).toBe(true);
    expect(coverSchema.safeParse({ ...cover, src: "https://x.dev/a.webp" }).success).toBe(false);
    expect(coverSchema.safeParse({ ...cover, src: "/work/../secret.webp" }).success).toBe(false);
    expect(coverSchema.safeParse({ ...cover, alt: "" }).success).toBe(false);
    expect(plateSchema.safeParse({ kind: "stripes", caption: "Stand-in" }).success).toBe(false);
    expect(projectFrontmatterSchema.safeParse({ ...project("ankur").meta, line: "Too short" }).success).toBe(
      false,
    );
  });
});

describe("skills", () => {
  it("has one rung for every level", () => {
    expect(RUNGS.flatMap((r) => r.levels).sort()).toEqual([...LEVELS].sort());
  });
  it("shows every skill once, strongest first", () => {
    const rungs = skillRungs(content.skills);
    expect(rungs.map((r) => r.word)).toEqual(["Expert", "Advanced", "Confident", "Comfortable", "Learning"]);
    expect(rungs.flatMap((r) => r.skills)).toHaveLength(content.skills.length);
    expect(rungs[0].skills.map((s) => s.name)).toEqual(["JavaScript"]);
    expect(skillRungs(content.skills.filter((s) => s.level === "B1"))).toHaveLength(1);
  });
});

describe("the About book", () => {
  it("puts Origins and On design on the left, the rest on the right, numbered in reading order", () => {
    const { left, right } = bookPages(content.about);
    expect(left.map(({ chapter, n }) => [n, chapter.meta.slug])).toEqual([
      [1, "origins"],
      [2, "design-beliefs"],
    ]);
    expect(right.map(({ chapter, n }) => [n, chapter.meta.slug])).toEqual([
      [3, "education"],
      [4, "experience"],
    ]);
  });
  it("keeps the reading bar inside its track", () => {
    expect(readPercent(0, 193)).toBe(0);
    expect(readPercent(193, 193)).toBe(100);
    expect(readPercent(1, 193)).toBeCloseTo(0.518, 2);
  });
});

describe("How I work on the sheet", () => {
  it("has short plain text for every step and a plain number for every kept idea", () => {
    for (const s of howSteps) expect(s.plainText.length).toBeLessThanOrEqual(140);
    const notes: readonly { dropped?: boolean; plain?: object }[] = howNotes;
    for (const n of notes) expect(!!n.plain).toBe(!n.dropped);
  });
});

describe("the door picture", () => {
  it("stays inside the 1440 × 900 hero frame and keeps its shape in both exports", () => {
    expect(DOOR_CROP.x + DOOR_CROP.w).toBeLessThanOrEqual(1440);
    expect(DOOR_CROP.y + DOOR_CROP.h).toBeLessThanOrEqual(900);
    for (const { width, height } of DOOR_SIZES) {
      expect(width / height).toBeCloseTo(DOOR_CROP.w / DOOR_CROP.h, 2);
      for (const ext of ["avif", "webp"]) {
        expect(existsSync(path.join(root, `assets/room/door-${width}.${ext}`))).toBe(true);
      }
    }
  });
});
