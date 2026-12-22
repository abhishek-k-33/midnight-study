import { describe, expect, it } from "vitest";
import { FRAME, HERO_REST, viewFor } from "@/lib/room/world";
import { DOOR_CROP } from "./door";
import { canUncover, doorEnd, onBreak, onto, STILL_MS, timesFor } from "./passage";

describe("doorEnd", () => {
  it("is the crop at its own place at 1440 × 900 (1 unit = 1px, hero at rest)", () => {
    // the hero at rest puts world (1368, 820) on 45% / 50% of the viewport
    const e = doorEnd(1440, 900);
    expect(e.x).toBeCloseTo(0.45 * 1440 + (FRAME.x + DOOR_CROP.x - 1368), 5);
    expect(e.y).toBeCloseTo(450 + (FRAME.y + DOOR_CROP.y - 820), 5);
    expect([e.w, e.h]).toEqual([DOOR_CROP.w, DOOR_CROP.h]);
  });

  it.each([
    [1920, 1080],
    [1024, 640],
    [1280, 1000],
    [2560, 1080],
  ])("follows the camera at %i × %i", (vw, vh) => {
    const v = viewFor(HERO_REST, vw, vh);
    const e = doorEnd(vw, vh);
    expect((e.x - v.tx) / v.S - FRAME.x).toBeCloseTo(DOOR_CROP.x, 5);
    expect((e.y - v.ty) / v.S - FRAME.y).toBeCloseTo(DOOR_CROP.y, 5);
    expect((e.x + e.w - v.tx) / v.S - FRAME.x).toBeCloseTo(DOOR_CROP.x + DOOR_CROP.w, 5);
    expect(e.w / e.h).toBeCloseTo(DOOR_CROP.w / DOOR_CROP.h, 5);
  });
});

describe("onto", () => {
  it("moves and scales one box onto another", () => {
    const box = { x: 100, y: 50, w: 200, h: 400 };
    expect(onto(box, box)).toBe("translate(0px, 0px) scale(1, 1)");
    expect(onto(box, { x: 40, y: 90, w: 100, h: 100 })).toBe("translate(-60px, 40px) scale(0.5, 0.25)");
  });
});

describe("timesFor", () => {
  it("covers the page before it changes, and always ends within the limit", () => {
    for (const way of ["door", "fade"] as const)
      for (const reduced of [false, true]) {
        const t = timesFor(way, reduced);
        expect(t.push).toBeGreaterThanOrEqual(t.cover);
        expect(t.arrive).toBeGreaterThanOrEqual(t.push);
        expect(t.arrive + t.out).toBeLessThan(t.limit);
      }
  });

  it("gives the door 2.5s and the fade 1.5s at most", () => {
    expect(timesFor("door", false).limit).toBe(2500);
    expect(timesFor("fade", false).limit).toBe(1500);
  });
});

describe("canUncover", () => {
  const t = timesFor("door", false);
  it("waits for the picture, the page, and two still frames", () => {
    expect(canUncover(t, 819, 300, 5)).toBe(false);
    expect(canUncover(t, 1200, null, 5)).toBe(false);
    expect(canUncover(t, 900, 20, 1)).toBe(false);
    expect(canUncover(t, 820, 20, 2)).toBe(true);
  });
  it("does not wait for a page the visitor is scrolling", () => {
    expect(canUncover(t, 900, STILL_MS, 0)).toBe(true);
  });
});

describe("onBreak", () => {
  it("cancels before the page change; after it only Back removes the layers", () => {
    expect(onBreak("escape", false)).toBe("cancel");
    expect(onBreak("back", false)).toBe("cancel");
    expect(onBreak("escape", true)).toBe("ignore");
    expect(onBreak("back", true)).toBe("drop");
  });
});
