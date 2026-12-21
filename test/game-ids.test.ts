import path from "node:path";
import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { site } from "@/content/site";
import { skills } from "@/content/skills";
import { BookMdx } from "@/components/book/BookMdx";
import { DiagramRail } from "@/components/book/DiagramRail";
import { loadContent } from "@/lib/content/collect";
import { gameIds } from "@/lib/content/game-ids";

/**
 * Cache Components keeps up to three visited routes mounted (hidden with
 * <Activity>): after / → a game → "Next game" → Back, the room and two games
 * share one document. No id may appear twice, in one game or across games.
 */

const ids = (html: string) => [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
const dupes = (list: string[]) => [...new Set(list.filter((id, i) => list.indexOf(id) !== i))];

/** The ids a game page renders: its own ids, the MDX body and the pinned diagram rail. */
async function gamePage(slug: string, body: string, file: string) {
  const g = gameIds(slug);
  const content = await BookMdx({ source: body, file, ids: g });
  const html = renderToStaticMarkup(
    createElement(Fragment, null, content, createElement(DiagramRail, { body, ids: g })),
  );
  return [g.content, g.title, g.summary, ...ids(html)];
}

describe("gameIds", () => {
  it("scopes every id to the slug, never the room's ids", () => {
    const a = gameIds("boardscan");
    const b = gameIds("visual-ci");
    const list = (g: typeof a) => [
      g.content,
      g.title,
      g.summary,
      g.final,
      g.differently,
      g.move(1),
      g.diagram(1),
      g.diagram(1, true),
    ];
    expect(dupes(list(a))).toEqual([]);
    expect(list(a).filter((id) => list(b).includes(id))).toEqual([]);
    // the room page's <main> and section ids (app/study/page.tsx, components/room)
    for (const room of [
      "content",
      "work",
      "about",
      "skills",
      "contact",
      "statement",
      "how-i-work",
      "reading",
    ]) {
      expect(list(a)).not.toContain(room);
    }
  });

  it("two real case studies rendered side by side share no id (and none repeats inside one)", async () => {
    const games = loadContent(path.join(process.cwd(), "content"), { skills, site }).projects.filter(
      (p) => p.meta.caseStudy,
    );
    expect(games.length).toBeGreaterThanOrEqual(2);
    const pages = await Promise.all(games.map((p) => gamePage(p.meta.slug, p.body, p.file)));
    for (const page of pages) expect(dupes(page)).toEqual([]);
    expect(dupes(pages.flat())).toEqual([]);
    // the arrows' SVG markers are among them (inline diagram + rail copy)
    expect(pages.flat().some((id) => /-ah-/.test(id))).toBe(true);
  });
});

describe("case-study body wording", () => {
  it("uses plain words: Step n, What I learned, Results; no marks, piece names or squares read out", async () => {
    const projects = loadContent(path.join(process.cwd(), "content"), { skills, site }).projects.filter(
      (p) => p.meta.caseStudy,
    );
    for (const p of projects) {
      const content = await BookMdx({ source: p.body, file: p.file, ids: gameIds(p.meta.slug) });
      const html = renderToStaticMarkup(createElement(Fragment, null, content));
      expect(html).toMatch(/>Step 1</);
      expect(html).toContain("Results");
      expect(html).not.toMatch(/Final position|Lesson<|play differently|move__mark|role="img"/);
      // the board pictures are decoration: nothing in them is read out
      expect(html).not.toMatch(/aria-label="[^"]*\b(Queen|Rook|Knight|Bishop|Pawn|King)\b/);
      if (p.body.includes("<Lesson>")) expect(html).toContain("What I learned");
    }
  });
});
