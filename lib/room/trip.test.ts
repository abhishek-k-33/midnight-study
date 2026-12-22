import { describe, expect, it } from "vitest";
import { broughtThere, followStep, isTrip, JUMP_MS, textIn, tripMs } from "./trip";
import {
  arcDip,
  buildLegs,
  mixCamera,
  SCENES,
  sceneUnit,
  smooth,
  viewAt,
  viewDistance,
  type SceneId,
  type View,
} from "./world";

const [vw, vh] = [1440, 900];
const heights = SCENES.map((s) => s.len * vh);
const tops = heights.map((_, i) => heights.slice(0, i).reduce((a, b) => a + b, 0));
const legs = buildLegs(tops, heights[0], vw, vh);
const idx = (id: SceneId) => SCENES.findIndex((s) => s.id === id);

describe("tripMs", () => {
  it("grows with the distance, between 650 and 900ms", () => {
    expect(tripMs(0)).toBe(650);
    expect(tripMs(500)).toBe(650);
    expect(tripMs(1000)).toBe(800);
    expect(tripMs(5000)).toBe(900);
  });
});

describe("isTrip", () => {
  const unit = sceneUnit(vw, vh);
  it("two or more scenes away, either way, however short", () => {
    expect(isTrip(2, 4, 100, unit)).toBe(true);
    expect(isTrip(6, 2, -100, unit)).toBe(true);
  });
  it("a neighbour only when it is over 2.5 screens away", () => {
    expect(isTrip(2, 3, 2.5 * unit, unit)).toBe(false);
    expect(isTrip(3, 2, -2.4 * unit, unit)).toBe(false);
    expect(isTrip(3, 4, 5 * unit, unit)).toBe(true);
    expect(isTrip(4, 3, -5 * unit, unit)).toBe(true);
  });
});

describe("textIn", () => {
  it("never before the scroll has jumped, fully in at the end", () => {
    for (const total of [430, 650, 900]) {
      expect(textIn(JUMP_MS, total)).toBe(0);
      expect(textIn(total, total)).toBe(1);
    }
    expect(textIn(580, 900)).toBe(0);
    expect(textIn(740, 900)).toBeCloseTo(0.5, 6);
  });
});

describe("broughtThere", () => {
  const range = [5000, 5700] as const;
  it("a leap from far into the scene, or just short of it (the browser centres what it focuses)", () => {
    expect(broughtThere(0, 5000, range, 900)).toBe(true);
    expect(broughtThere(0, 4400, range, 900)).toBe(true);
    expect(broughtThere(12000, 6200, range, 900)).toBe(true);
  });
  it("not the visitor's own scrolling: still far, or already near when it began", () => {
    expect(broughtThere(0, 120, range, 900)).toBe(false);
    expect(broughtThere(4500, 5000, range, 900)).toBe(false);
  });
});

describe("followStep", () => {
  it("one 33ms step equals two 16.5ms steps", () => {
    expect(followStep(0, 1000, 33)).toBeCloseTo(followStep(followStep(0, 1000, 16.5), 1000, 16.5), 6);
  });
  it("is the old 18% per frame at 60 Hz", () => {
    expect(followStep(0, 1, 1000 / 60)).toBeCloseTo(0.18, 3);
  });
  it("a long frame counts for 50ms at most", () => {
    expect(followStep(0, 1, 5000)).toBe(followStep(0, 1, 50));
  });
});

describe("a trip's camera", () => {
  const nav: SceneId[] = ["work", "how-i-work", "about", "skills", "contact"];
  it("starts on the view it left, ends exactly on the scroll's own view, and moves gently", () => {
    for (const a of ["top", ...nav] as SceneId[])
      for (const b of nav) {
        if (Math.abs(idx(a) - idx(b)) < 2) continue;
        const from = viewAt(tops[idx(a)], legs, vw, vh);
        const to = viewAt(tops[idx(b)], legs, vw, vh);
        const dip = arcDip(from, to, vw, vh);
        const at = (t: number) => mixCamera(from, to, smooth(t), vw, vh, dip);
        const near = (v: View, w: View) => {
          expect(v.S).toBeCloseTo(w.S, 6);
          expect(v.tx).toBeCloseTo(w.tx, 3);
          expect(v.ty).toBeCloseTo(w.ty, 3);
        };
        near(at(0), from);
        near(at(1), to);
        // px per 60 Hz frame (today's glide peaks at 300 to 650 on the long ones)
        const n = Math.round(tripMs(viewDistance(from, to, vw, vh)) / (1000 / 60));
        for (let k = 1; k <= n; k++) {
          const v = at(k / n);
          expect(viewDistance(at((k - 1) / n), v, vw, vh) * v.S).toBeLessThan(60);
        }
      }
  });
});
