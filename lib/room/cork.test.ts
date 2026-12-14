import { describe, expect, it } from "vitest";
import type { Skill } from "@/lib/content/schemas";
import { SKILL_GROUPS } from "@/lib/content/schemas";
import {
  BOARD,
  buildDecks,
  CARD,
  cardAnchor,
  cardBox,
  cardLabel,
  deckBox,
  deckHeight,
  deckKey,
  innerEdge,
  levelBadge,
  levelSteps,
  MAX_DECK,
  MID,
  NOTE,
  PAD,
  slotOf,
  slugify,
  STRIP,
  stripLabel,
  threadPath,
  TOKEN_R,
  TOKEN_Y,
  tokenCentre,
  topsForCamera,
  visualOrder,
  type DeckData,
  type ProofProject,
} from "./cork";
import { CORK, CORK_SEAT } from "./world";
import { skills as SKILLS } from "@/content/skills";

const skill = (name: string, group: Skill["group"], level: Skill["level"] = "B1"): Skill => ({
  name,
  group,
  level,
  aliases: [],
  placeholder: true,
});

describe("deck maths (shingled)", () => {
  it("puts the top card at the front and keeps the strips in group order", () => {
    expect([0, 1, 2, 3].map((i) => slotOf(i, 0, 4))).toEqual([3, 0, 1, 2]);
    expect([0, 1, 2, 3].map((i) => slotOf(i, 2, 4))).toEqual([0, 1, 3, 2]);
    expect([0, 1, 2, 3].map((i) => slotOf(i, 3, 4))).toEqual([0, 1, 2, 3]);
    expect(slotOf(0, 0, 1)).toBe(0);
  });

  it("lists the cards as they show, back to front", () => {
    expect(visualOrder(0, 4)).toEqual([1, 2, 3, 0]);
    expect(visualOrder(2, 4)).toEqual([0, 1, 3, 2]);
    expect(visualOrder(0, 0)).toEqual([]);
    // visualOrder and slotOf agree
    for (const top of [0, 3, 5]) visualOrder(top, 6).forEach((i, k) => expect(slotOf(i, top, 6)).toBe(k));
  });

  it("moves along the deck with the toolbar keys (wrapping), and ignores others", () => {
    expect(deckKey("ArrowDown", 0, 4)).toBe(1);
    expect(deckKey("ArrowRight", 3, 4)).toBe(0);
    expect(deckKey("ArrowUp", 0, 4)).toBe(3);
    expect(deckKey("ArrowLeft", 2, 4)).toBe(1);
    expect(deckKey("Home", 2, 4)).toBe(0);
    expect(deckKey("End", 0, 4)).toBe(3);
    expect(deckKey("Enter", 0, 4)).toBeNull();
    expect(deckKey(" ", 0, 4)).toBeNull();
    expect(deckKey("ArrowDown", 0, 0)).toBeNull();
  });
});

describe("levels", () => {
  it("fills one square per CEFR step and all six for Native", () => {
    expect(levelSteps("A1")).toBe(1);
    expect(levelSteps("B2")).toBe(4);
    expect(levelSteps("C2")).toBe(6);
    expect(levelSteps("Native")).toBe(6);
  });

  it("badges the level, Native as N", () => {
    expect(levelBadge("C1")).toBe("C1");
    expect(levelBadge("Native")).toBe("N");
  });

  it("names the card button like the spec (§5.7)", () => {
    expect(cardLabel("React", "C1")).toBe("React, Fluent C1. Show projects");
    expect(cardLabel("JavaScript", "Native")).toBe("JavaScript, Native. Show projects");
    expect(cardLabel("Python", "B2")).toBe("Python, Upper intermediate B2. Show projects");
  });

  it("names a strip button by what it does", () => {
    expect(stripLabel("Python", "B2")).toBe("Python, Upper intermediate B2. Bring to top");
    expect(stripLabel("JavaScript", "Native")).toBe("JavaScript, Native. Bring to top");
  });
});

describe("buildDecks", () => {
  const proof: ProofProject = {
    slug: "visual-ci",
    title: "Visual CI",
    piece: "queen",
    caseStudy: true,
    meta: "Queen · 1–0 shipped",
  };
  const skills = [
    skill("Node.js", "Backend & tools"),
    skill("JavaScript", "Languages", "Native"),
    skill("TypeScript", "Languages"),
  ];

  it("makes one deck per group in group order, leaving empty groups out", () => {
    const decks = buildDecks(skills, SKILL_GROUPS, () => []);
    expect(decks.map((d) => d.group)).toEqual(["Languages", "Backend & tools"]);
    expect(decks[0].cards.map((c) => c.name)).toEqual(["JavaScript", "TypeScript"]);
    expect(decks[1].id).toBe("backend-tools");
  });

  it("gives every card a unique id, its level and its proof", () => {
    const decks = buildDecks([...skills, skill("Node JS", "Backend & tools")], SKILL_GROUPS, (s) =>
      s.name === "Node.js" ? [proof] : [],
    );
    const ids = decks.flatMap((d) => d.cards.map((c) => c.id));
    expect(new Set(ids).size).toBe(ids.length);
    const node = decks[1].cards[0];
    expect(node).toMatchObject({ id: "node-js", unsure: true, proof: [proof] });
    expect(decks[1].cards[1].id).toBe("node-js-x");
  });

  it("slugifies group names", () => {
    expect(slugify("Frontend & design")).toBe("frontend-design");
    expect(slugify("AI & vision")).toBe("ai-vision");
  });
});

describe("topsForCamera", () => {
  const decks: DeckData[] = [
    {
      group: "A",
      id: "a",
      cards: ["a1", "a2", "a3"].map((id) => ({ id, name: id, level: "B1", unsure: false, proof: [] })),
    },
    {
      group: "B",
      id: "b",
      cards: ["b1", "b2"].map((id) => ({ id, name: id, level: "B1", unsure: false, proof: [] })),
    },
  ];

  it("keeps each deck's top card when nothing is in use", () => {
    expect(topsForCamera(decks, { a: 1 }, [], null)).toEqual({ a: 1, b: 0 });
  });

  it("puts the card last turned over on top of its deck", () => {
    expect(topsForCamera(decks, {}, ["a3", "b2", "a2"], null)).toEqual({ a: 1, b: 1 });
  });

  it("puts the card with keyboard focus on top, above any turned card", () => {
    expect(topsForCamera(decks, {}, ["a2"], "a3")).toEqual({ a: 2, b: 0 });
  });

  it("clamps a stale top to the deck", () => {
    expect(topsForCamera(decks, { b: 9 }, [], null)).toEqual({ a: 0, b: 1 });
  });
});

describe("board layout", () => {
  const sizes = [4, 6, 4, 6];

  it("has room for every group of the real content", () => {
    const counts = new Map<string, number>();
    for (const sk of SKILLS) counts.set(sk.group, (counts.get(sk.group) ?? 0) + 1);
    expect(counts.size).toBeLessThanOrEqual(4);
    for (const n of counts.values()) expect(n).toBeLessThanOrEqual(MAX_DECK);
  });

  it("fits four decks and the middle column inside the board", () => {
    sizes.forEach((n, g) => {
      const d = deckBox(g, n);
      expect(d.h).toBe(deckHeight(n));
      expect(d.x).toBeGreaterThanOrEqual(PAD);
      expect(d.y).toBeGreaterThanOrEqual(PAD);
      expect(d.x + d.w).toBeLessThanOrEqual(BOARD.w - PAD);
      expect(d.y + d.h).toBeLessThanOrEqual(BOARD.h - PAD);
      const c = cardBox(g, n);
      expect(c).toMatchObject({ x: d.x, w: CARD.w, h: CARD.h });
      expect(c.y + c.h).toBe(d.y + d.h);
    });
    // the middle column lies between the left and the right decks
    expect(deckBox(1, 6).x - (deckBox(0, 4).x + deckBox(0, 4).w)).toBe(MID);
  });

  it("stands the decks of a row on one line, so their top cards line up", () => {
    expect(cardBox(0, 4).y).toBe(cardBox(1, 6).y);
    expect(cardBox(2, 4).y).toBe(cardBox(3, 6).y);
    expect(deckBox(0, 4).y - deckBox(1, 6).y).toBe(2 * STRIP);
    expect(deckHeight(6) - deckHeight(5)).toBe(STRIP);
  });

  it("anchors a thread on the card edge facing the middle", () => {
    const l = cardAnchor(2, 4);
    const r = cardAnchor(3, 6);
    expect(l.x).toBe(cardBox(2, 4).x + CARD.w);
    expect(r.x).toBe(cardBox(3, 6).x);
    expect(l.x).toBe(innerEdge(2));
    expect(l.y).toBeGreaterThan(cardBox(2, 4).y);
    expect(l.y).toBeLessThan(cardBox(2, 4).y + CARD.h);
  });

  it("stacks the middle column: tokens centred on the board, pencil note at the foot", () => {
    const ys = [0, 1, 2, 3].map((i) => tokenCentre(i, 4).y);
    expect(ys[0] - TOKEN_R).toBeGreaterThan(PAD);
    expect(ys[3]).toBeLessThanOrEqual(TOKEN_Y.last);
    expect(TOKEN_Y.last + 40).toBeLessThan(NOTE.y); // a token's label stays clear of the note
    expect(NOTE.y + NOTE.h).toBeLessThanOrEqual(BOARD.h - PAD);
    // centred on the board's middle: the gap between the two rows of decks
    expect((ys[0] + ys[3]) / 2).toBeCloseTo(BOARD.h / 2);
    expect((TOKEN_Y.first + TOKEN_Y.last) / 2).toBeCloseTo(BOARD.h / 2);
    // a token (and its label) fits the column with clear cork beside it
    expect(MID - 2 * TOKEN_R).toBeGreaterThanOrEqual(24);
    // evenly, never more than TOKEN_Y.step apart
    expect(ys[1] - ys[0]).toBeCloseTo(ys[3] - ys[2]);
    expect(ys[1] - ys[0]).toBeLessThanOrEqual(TOKEN_Y.step);
    expect(tokenCentre(0, 1).x).toBe(BOARD.w / 2);
    // many projects squeeze into the same span
    const many = Array.from({ length: 9 }, (_, i) => tokenCentre(i, 9).y);
    expect(many[0]).toBeGreaterThanOrEqual(TOKEN_Y.first - 1e-9);
    expect(many[8]).toBeLessThanOrEqual(TOKEN_Y.last + 1e-9);
  });

  it("runs a thread down the gap and into the token's side facing the deck", () => {
    const parse = (d: string) =>
      d
        .match(/M(\S+) (\S+)Q(\S+) (\S+) (\S+) (\S+)/)!
        .slice(1)
        .map(Number);
    const t = tokenCentre(0, 4);
    const [x0, y0, cx, cy, x1, y1] = parse(threadPath(2, cardAnchor(2, 4), t));
    expect(x0).toBe(innerEdge(2));
    expect(y0).toBeCloseTo(cardAnchor(2, 4).y, 1);
    expect([x1, y1]).toEqual([t.x - TOKEN_R, t.y]); // the rim, on the left
    expect(cy).toBe(t.y);
    expect(cx).toBeGreaterThan(innerEdge(2)); // in the gap, not over the deck
    expect(cx).toBeLessThan(t.x - TOKEN_R);
    const [rx0, , rcx, , rx1] = parse(threadPath(3, cardAnchor(3, 6), t));
    expect(rx0).toBe(innerEdge(3));
    expect(rx1).toBe(t.x + TOKEN_R); // the rim, on the right
    expect(rcx).toBeLessThan(innerEdge(3));
    expect(rcx).toBeGreaterThan(t.x + TOKEN_R);
  });

  it("matches the drawn cork in the world (same aspect, bottom edge where the seat is)", () => {
    expect(CORK.w / CORK.h).toBeCloseTo(BOARD.w / BOARD.h, 2);
    expect(CORK_SEAT.y).toBe(CORK.y + CORK.h);
    expect(CORK_SEAT.w).toBe(CORK.w);
    // the board hangs above the hero view (world y ≈ 370 is its top edge)
    expect(CORK.y + CORK.h).toBeLessThan(360);
  });
});
