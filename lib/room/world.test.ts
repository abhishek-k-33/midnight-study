import { describe, expect, it } from "vitest";
import * as world from "./world";
import {
  buildLegs,
  CEIL,
  defaultFree,
  FRAME,
  GAP,
  HERO_PUSH,
  HERO_REST,
  inView,
  isShot,
  legPeak,
  MAX_SPEED,
  mixCamera,
  SCENES,
  sceneUnit,
  sceneView,
  unitPx,
  viewAt,
  viewFor,
  WORLD,
  type View,
} from "./world";

const screen = (v: View, x: number, y: number) => [x * v.S + v.tx, y * v.S + v.ty];
const SIZES = [
  [1024, 640],
  [1024, 768],
  [1440, 900],
  [1920, 1080],
  [2560, 1080],
] as const;
const timeline = (vw: number, vh: number) => {
  const heights = SCENES.map((s, i) => s.len * (i === 0 ? vh : sceneUnit(vw, vh)));
  const tops = heights.map((_, i) => heights.slice(0, i).reduce((a, b) => a + b, 0));
  return { tops, legs: buildLegs(tops, heights[0], vw, vh) };
};

describe("camera world", () => {
  it("hero rest reproduces the M1 wide frame (45/55 bleed split, centred vertically)", () => {
    for (const [vw, vh] of [
      [1440, 900],
      [1024, 768],
      [1920, 1080],
    ]) {
      const u = unitPx(vw, vh);
      const v = viewFor(HERO_REST, vw, vh);
      const left = Math.min(0, vw - 1440 * u) * 0.45;
      const [fx, fy] = screen(v, FRAME.x, FRAME.y);
      expect(fx).toBeCloseTo(left, 3);
      expect(fy).toBeCloseTo(vh / 2 - 450 * u, 3);
      expect(v.S).toBeCloseTo(u, 6);
    }
  });

  it("hero push keeps M1's transform origin in place, 27 units up, at 1.22×", () => {
    const [vw, vh] = [1440, 900];
    const v = viewFor(HERO_PUSH, vw, vh);
    const [ox, oy] = screen(v, 1664.6, 1054);
    expect(ox).toBeCloseTo(944.6, 1);
    expect(oy).toBeCloseTo(684 - 27, 1);
    expect(v.S).toBeCloseTo(1.22, 6);
  });

  it("every view (settled and mid-pan) keeps the drawn world covering the viewport", () => {
    for (const [vw, vh] of SIZES) {
      const { legs } = timeline(vw, vh);
      const views = [
        ...SCENES.map((s) => sceneView(s, vw, vh)),
        ...legs.flatMap((l) => [0.25, 0.5, 0.75].map((t) => mixCamera(l.a, l.b, t, vw, vh, l.dip))),
      ];
      for (const v of views) {
        expect(v.tx).toBeLessThanOrEqual(1e-6);
        expect(v.ty).toBeLessThanOrEqual(CEIL * v.S + 1e-6);
        expect(v.tx + WORLD.W * v.S).toBeGreaterThanOrEqual(vw - 1e-6);
        expect(v.ty + WORLD.H * v.S).toBeGreaterThanOrEqual(vh - 1e-6);
      }
    }
  });

  it("each scene's subject sits in the free area, ≥ 48px clear of its panel and below the header", () => {
    for (const [vw, vh] of SIZES) {
      for (const s of SCENES) {
        if (!isShot(s.key)) continue;
        const f = defaultFree(s.side, vw, vh);
        const v = sceneView(s, vw, vh, f);
        const [x, y, w, h] = s.key.box;
        const [l, t] = screen(v, x, y);
        const [r, b] = screen(v, x + w, y + h);
        if (s.side === "left") expect(l).toBeGreaterThanOrEqual(f.l + GAP - 0.5);
        else expect(r).toBeLessThanOrEqual(f.r - GAP + 0.5);
        expect(t).toBeGreaterThanOrEqual(f.t - 0.5);
        expect(b).toBeLessThanOrEqual(vh + 0.5);
      }
    }
  });

  it("camera moves zoom geometrically, pull back on long pans and end on the target views", () => {
    const [vw, vh] = [1440, 900];
    const a = sceneView(SCENES[1], vw, vh);
    const b = sceneView(SCENES[2], vw, vh);
    expect(mixCamera(a, b, 0, vw, vh)).toEqual(a);
    const end = mixCamera(a, b, 1, vw, vh, -0.5);
    expect(end.S).toBeCloseTo(b.S, 6);
    expect(end.tx).toBeCloseTo(b.tx, 3);
    expect(mixCamera(a, b, 0.5, vw, vh).S).toBeCloseTo(Math.sqrt(a.S * b.S), 6);
    expect(mixCamera(a, b, 0.5, vw, vh, -0.5).S).toBeCloseTo(Math.sqrt(a.S * b.S) * Math.exp(-0.5), 6);
  });

  it("timeline: rest at the top, push held through the hero, settled on each scene at its top", () => {
    const [vw, vh] = [1440, 900];
    const { tops, legs } = timeline(vw, vh);
    expect(viewAt(0, legs, vw, vh)).toEqual(viewFor(HERO_REST, vw, vh));
    expect(viewAt(tops[1] - vh, legs, vw, vh)).toEqual(viewFor(HERO_PUSH, vw, vh));
    SCENES.forEach((s, i) => {
      if (i === 0) return;
      const at = viewAt(tops[i] + 10, legs, vw, vh);
      const want = sceneView(s, vw, vh);
      expect(at.S).toBeCloseTo(want.S, 6);
      expect(at.tx).toBeCloseTo(want.tx, 3);
      expect(at.ty).toBeCloseTo(want.ty, 3);
    });
  });

  it("pans never outrun the scroll by much (peak ≤ 1.3× the text's speed up to 16:9) and keep each scene's hold", () => {
    for (const [vw, vh] of SIZES) {
      const { tops, legs } = timeline(vw, vh);
      for (let i = 2; i < legs.length; i++) {
        const leg = legs[i];
        // 21:9 ultrawide: travel outgrows the borrowable hold on the vertical pan to Skills
        const limit = vw / vh > 2 ? 1.8 : MAX_SPEED + 0.1;
        expect(legPeak(leg.a, leg.b, leg.dip, vw, vh) / (leg.y1 - leg.y0)).toBeLessThanOrEqual(limit);
        const prev = SCENES[i - 1];
        // the previous scene stays settled for at least its minimum hold
        expect(leg.y0 - legs[i - 1].y1).toBeGreaterThanOrEqual((prev.minHold ?? 0.3) * sceneUnit(vw, vh) - 1);
      }
      // the statement: fills in its first 0.45vh, then the finished sentence is held
      expect(legs[2].y0 - tops[1]).toBeGreaterThanOrEqual(vh - 1);
    }
  });

  it("Projects, About and Skills rest for at least 0.6 screen at 1440 × 900", () => {
    const { legs } = timeline(1440, 900);
    for (const id of ["work", "about", "skills"]) {
      const i = SCENES.findIndex((s) => s.id === id);
      expect((legs[i + 1].y0 - legs[i].y1) / sceneUnit(1440, 900)).toBeGreaterThanOrEqual(0.6);
    }
  });

  it("knows when Mero is out of shot", () => {
    const [vw, vh] = [1440, 900];
    expect(inView(viewFor(HERO_REST, vw, vh), 1664, 1094, vw, vh)).toBe(true);
    expect(inView(sceneView(SCENES[4], vw, vh), 1664, 1094, vw, vh)).toBe(false);
  });
});

describe("the board stands on the side table (seat framing)", () => {
  it("puts the tabletop under the measured board, without a clamp shift at 1440×900", () => {
    const { sceneDef, viewFor, TABLE_SEAT } = world;
    const key = sceneDef("work").key;
    const free = { l: 436, r: 1440, t: 74, b: 900, seat: { x: 836, y: 773, w: 588 } };
    const v = viewFor(key, 1440, 900, free);
    expect(TABLE_SEAT.x * v.S + v.tx).toBeCloseTo(836, 0);
    expect(TABLE_SEAT.y * v.S + v.ty).toBeCloseTo(773, 0);
    expect(v.S).toBeCloseTo(588 / TABLE_SEAT.w, 3);
  });
});

describe("sheetSeat (the scoresheet rides on the board's spot, camera)", () => {
  const { sheetSeat, TABLE_SEAT } = world;
  // where a world spot lands on screen at view v
  const at = (s: { x: number; y: number }, v: { S: number; tx: number; ty: number }) => [
    s.x * v.S + v.tx,
    s.y * v.S + v.ty,
  ];

  it("is the board's own spot when the world is not clamped (so both move as one)", () => {
    expect(sheetSeat(0, 200, 0.4)).toEqual(TABLE_SEAT);
    expect(sheetSeat(0.3, 200, 0.4)).toEqual(TABLE_SEAT);
  });

  it("follows a clamp shift as far as the screen allows, and keeps the rest as a fixed world offset", () => {
    const held = { S: 0.4, tx: -100, ty: 20 };
    // room for the whole shift: same spot as the board
    expect(sheetSeat(60, 100, held.S).x).toBeCloseTo(TABLE_SEAT.x, 6);
    // only 25px of room: while held it lands 35px left of the board's spot
    const s = sheetSeat(60, 25, held.S);
    expect(at(s, held)[0] - at(TABLE_SEAT, held)[0]).toBeCloseTo(-35, 6);
    expect(s.y).toBe(TABLE_SEAT.y);
    // no room at all: it stays in its layout place (follows none of the shift)
    expect(at(sheetSeat(60, -5, held.S), held)[0] - at(TABLE_SEAT, held)[0]).toBeCloseTo(-60, 6);
  });

  it("is a world point: the gap to the board scales with the zoom instead of sliding", () => {
    const s = sheetSeat(60, 25, 0.4);
    for (const v of [
      { S: 0.4, tx: -100, ty: 20 },
      { S: 0.2, tx: 300, ty: -50 },
      { S: 0.8, tx: -900, ty: 10 },
    ]) {
      const gap = at(s, v)[0] - at(TABLE_SEAT, v)[0];
      expect(gap).toBeCloseTo((-35 / 0.4) * v.S, 6);
    }
  });
});
