import path from "node:path";
import { serialize } from "next-mdx-remote/serialize";
import { describe, expect, it } from "vitest";
import { site } from "@/content/site";
import { skills } from "@/content/skills";
import { legalMoves, parsePosition, pickTarget, ring, stepSquare, Board } from "@/lib/chess";
import { lintCaseStudy, mdxError } from "./casestudy";
import { loadContent } from "./collect";
import { boardLabel, nextGame } from "./derive";

const CONTENT = path.join(process.cwd(), "content");

const GOOD = `
<Move n="1" mark="!" title="Open" position="Qd1 e4" from="d1" caption="Start.">

Text <Note>note</Note>

</Move>

<Move n="2" mark="?" title="Slip" position="Qd2 e4" caption="Oops.">

Text

<Lesson>Learnt.</Lesson>

</Move>

<FinalPosition>
<Outcome request="Ship it" result="1 release" />
</FinalPosition>
`;

describe("lintCaseStudy", () => {
  it("accepts a well-formed case study", () => {
    expect(lintCaseStudy(GOOD)).toEqual([]);
  });

  it("names the line and the problem", () => {
    const bad = GOOD.replace('mark="!"', 'mark="!!!"').replace('n="2"', 'n="3"');
    const problems = lintCaseStudy(bad);
    expect(problems.some((p) => /^line 2: <Move> mark:/.test(p))).toBe(true);
    expect(
      problems.some((p) => p.includes('n="3": moves must be numbered') && p.includes("expected 2")),
    ).toBe(true);
  });

  it("requires a Lesson inside ? and ?! moves", () => {
    const problems = lintCaseStudy(GOOD.replace("<Lesson>Learnt.</Lesson>", ""));
    expect(problems).toEqual(['line 8: <Move> is marked "?" and needs a <Lesson> box inside it']);
  });

  it("rejects unknown components, JS props, bad positions and a from square without a piece", () => {
    const problems = lintCaseStudy(
      GOOD.replace('position="Qd1 e4" from="d1"', 'position="Qd1 Zz9" from="h8"').replace(
        "<FinalPosition>",
        "<Chart data={x} />\n<FinalPosition>",
      ),
    );
    const all = problems.join("\n");
    expect(all).toMatch(/"Zz9" is not a piece on a square/);
    expect(all).toMatch(/<Chart> is not a case-study component/);
    // from= is only checked once the position itself is valid
    expect(lintCaseStudy(GOOD.replace('from="d1"', 'from="h8"')).join()).toMatch(/no piece on h8/);
  });

  it("needs moves and a final position with outcomes", () => {
    expect(lintCaseStudy("Just prose.")).toEqual([
      "a case study needs at least one <Move>",
      "a case study needs a <FinalPosition> with the result numbers",
    ]);
    expect(lintCaseStudy(GOOD.replace(/<Outcome[^>]*\/>/, ""))).toEqual([
      "<FinalPosition> needs at least one <Outcome request=… result=…/>",
    ]);
  });

  it("ignores components shown inside fenced code", () => {
    expect(lintCaseStudy(GOOD + "\n```mdx\n<Chart />\n```\n")).toEqual([]);
  });

  it("reads MDX like the renderer: ~~~ fences, inline code, comments, > inside quotes", () => {
    const extra = [
      "~~~mdx",
      "<Chart />",
      "~~~",
      "",
      "Use `<Chart />` in prose.",
      "",
      "{/* <Chart /> is not used */}",
    ].join("\n");
    expect(lintCaseStudy(GOOD + "\n" + extra + "\n")).toEqual([]);
    expect(lintCaseStudy(GOOD.replace('caption="Start."', 'caption="a > b, then c"'))).toEqual([]);
  });

  it("reports lines of the whole file (fence lines and the frontmatter counted)", () => {
    const body = "\n```\ncode\n\nmore\n```\n\n" + GOOD.replace('mark="!"', 'mark="!!!"');
    // GOOD's first <Move> is on its line 2; the fence adds 7 lines before it
    expect(lintCaseStudy(body)[0]).toMatch(/^line 9: <Move> mark:/);
    // a body that starts on line 15 of its file (after 14 lines of frontmatter)
    expect(lintCaseStudy(body, 15)[0]).toMatch(/^line 23: <Move> mark:/);
  });

  it("reports a parse error with its line", () => {
    expect(lintCaseStudy('\n\n<Move n="1"', 4)[0]).toMatch(/^line 6: MDX could not be parsed/);
  });

  it("checks where components may sit", () => {
    const outcomeOutside = GOOD.replace(
      "</FinalPosition>",
      '</FinalPosition>\n\n<Outcome request="Stray" result="1" />',
    );
    expect(lintCaseStudy(outcomeOutside).join()).toMatch(/<Outcome> must be inside a <FinalPosition>/);

    const lessonAfter = GOOD.replace(
      "<Lesson>Learnt.</Lesson>\n\n</Move>",
      "</Move>\n\n<Lesson>Learnt.</Lesson>",
    );
    const problems = lintCaseStudy(lessonAfter).join("\n");
    expect(problems).toMatch(/<Lesson> must be inside a <Move>/);
    expect(problems).toMatch(/needs a <Lesson> box inside it/);

    const nestedMove = GOOD.replace(
      "Text <Note>note</Note>",
      '<Move n="9" title="x" position="Qd1" caption="c"></Move>',
    );
    expect(lintCaseStudy(nestedMove).join()).toMatch(/<Move> must be at the top level, not inside <Move>/);

    const twice = GOOD + '\n<FinalPosition>\n<Outcome request="a" result="b" />\n</FinalPosition>\n';
    expect(lintCaseStudy(twice).join()).toMatch(/<FinalPosition> may only be used once/);
    const twiceDiff = GOOD + "\n<Differently>\n- a\n</Differently>\n<Differently>\n- b\n</Differently>\n";
    expect(lintCaseStudy(twiceDiff).join()).toMatch(/<Differently> may only be used once/);
  });

  it("checks a move arrow: to= needs from= and a square the piece can reach", () => {
    expect(lintCaseStudy(GOOD.replace('from="d1"', 'from="d1" to="d4"'))).toEqual([]);
    expect(lintCaseStudy(GOOD.replace('from="d1"', 'from="d1" to="e4"')).join()).toMatch(
      /to="e4": the piece on d1 cannot move there/,
    );
    expect(lintCaseStudy(GOOD.replace('from="d1"', 'to="d4"')).join()).toMatch(/to="d4": needs from=/);
  });

  it("every project records the file line its body starts on", () => {
    const projects = loadContent(CONTENT, { skills, site }).projects;
    expect(projects.every((p) => p.line > 1)).toBe(true);
  });
});

describe("real case studies", () => {
  const { projects } = loadContent(CONTENT, { skills, site });

  const open = projects.filter((p) => p.meta.caseStudy);

  it("every case study is valid (lint runs inside loadContent)", () => {
    expect(open.map((p) => p.meta.slug)).toEqual(["visual-ci", "boardscan", "ankur"]);
    for (const p of open) expect(lintCaseStudy(p.body), p.file).toEqual([]);
  });

  it("every body compiles as MDX", async () => {
    for (const p of projects) {
      await expect(serialize(p.body), p.file).resolves.toBeTruthy();
    }
  });

  it("an MDX compile error names the file", async () => {
    const err = await serialize('<Move n="1">\n\nunclosed').then(
      () => null,
      (e: unknown) => mdxError("projects/broken.mdx", e),
    );
    expect(err?.message).toMatch(/^projects\/broken\.mdx: MDX could not be compiled: /);
  });

  it("board labels read as one sentence", () => {
    const queen = projects.find((p) => p.meta.piece === "queen")!;
    expect(boardLabel(queen)).toBe("Queen on d1: Visual CI, flagship full-stack project, 1–0 shipped");
  });

  it('next game wraps around in game order, skipping "Coming soon" projects', () => {
    const order = open.map((p) => p.meta.slug);
    expect(nextGame(projects, order[0])?.meta.slug).toBe(order[1]);
    expect(nextGame(projects, order.at(-1)!)?.meta.slug).toBe(order[0]);
    expect(nextGame(projects, "nope")).toBeUndefined();
    expect(nextGame(projects, "miniblogs")).toBeUndefined();
  });
});

describe("board helpers", () => {
  it("parses a diagram position", () => {
    expect(parsePosition(" Qd1  Ra1 e4 ")).toEqual([
      { id: "queen-d1", type: "queen", square: "d1" },
      { id: "rook-a1", type: "rook", square: "a1" },
      { id: "pawn-e4", type: "pawn", square: "e4" },
    ]);
    expect(() => parsePosition("Qd1 Rd1")).toThrow(/two pieces on d1/);
    expect(() => parsePosition("Qi9")).toThrow(/"Qi9" is not a piece/);
    expect(() => parsePosition("")).toThrow(/empty/);
  });

  it("moves the keyboard cursor like the WAI-ARIA grid, from White's side", () => {
    expect(stepSquare("d1", "ArrowUp")).toBe("d2");
    expect(stepSquare("d1", "ArrowDown")).toBe("d1");
    expect(stepSquare("a4", "ArrowLeft")).toBe("a4");
    expect(stepSquare("g4", "ArrowRight")).toBe("h4");
    expect(stepSquare("e5", "Home")).toBe("a5");
    expect(stepSquare("e5", "End")).toBe("h5");
    expect(stepSquare("e5", "Home", true)).toBe("a8");
    expect(stepSquare("e5", "End", true)).toBe("h1");
  });

  it("rings and the default target", () => {
    expect(ring("d1", "d1")).toBe(0);
    expect(ring("d1", "f3")).toBe(2);
    const board = Board.from(parsePosition("Qd1 Ra1 Nf3 e4 c4"));
    const moves = legalMoves(board, "d1");
    expect(pickTarget(moves)).toBe("d4");
    expect(pickTarget([])).toBeNull();
  });
});

describe("case-study slug list (next.config → proxy 404)", () => {
  it("matches the validated content", async () => {
    const { caseStudySlugs } = await import("./slugs");
    const { projects } = loadContent(CONTENT, { skills, site });
    expect(caseStudySlugs(CONTENT)).toEqual(
      projects
        .filter((p) => p.meta.caseStudy)
        .map((p) => p.meta.slug)
        .sort(),
    );
  });
});
