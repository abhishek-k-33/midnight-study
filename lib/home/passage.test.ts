import { describe, expect, it } from "vitest";
import { FRAME, HERO_REST, viewFor } from "@/lib/room/world";
import { DOOR_CROP } from "./door";
import {
  canUncover,
  landing,
  onBreak,
  STILL_MS,
  timesFor,
  walkEase,
  walkIn,
  zoomed,
  type Box,
} from "./passage";

describe("landing", () => {
  it("is the crop at its own place at 1440 × 900 (1 unit = 1px, hero at rest)", () => {
    // the hero at rest puts world (1368, 820) on 45% / 50% of the viewport
    const e = landing(1440, 900).door;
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
    const e = landing(vw, vh).door;
    expect((e.x - v.tx) / v.S - FRAME.x).toBeCloseTo(DOOR_CROP.x, 5);
    expect((e.y - v.ty) / v.S - FRAME.y).toBeCloseTo(DOOR_CROP.y, 5);
    expect((e.x + e.w - v.tx) / v.S - FRAME.x).toBeCloseTo(DOOR_CROP.x + DOOR_CROP.w, 5);
    expect(e.w / e.h).toBeCloseTo(DOOR_CROP.w / DOOR_CROP.h, 5);
  });
});

describe("the still of the whole room", () => {
  it.each([
    [1440, 900],
    [1920, 950],
    [1024, 1300],
    [3440, 1300],
  ])("covers a %i × %i screen", (vw, vh) => {
    const { frame: f } = landing(vw, vh);
    expect(f.x).toBeLessThanOrEqual(0.01);
    expect(f.y).toBeLessThanOrEqual(0.01);
    expect(f.x + f.w).toBeGreaterThanOrEqual(vw - 0.01);
    expect(f.y + f.h).toBeGreaterThanOrEqual(vh - 0.01);
  });
});

describe("walkIn", () => {
  const [vw, vh] = [1440, 900];
  const land = landing(vw, vh);
  const opening: Box = { x: 900, y: 200, w: 400, h: 448 };
  const walk = walkIn({ opening, picture: zoomed(opening, 1.05, 200, 300), radius: 20 }, land, vw, vh);
  const parse = (t: string) => {
    const [x, y, sx, sy] = t.match(/-?[\d.]+(?:e-?\d+)?/g)!.map(Number);
    return { x, y, sx, sy };
  };
  /** where a point of the room (px in the still) is on screen at keyframe i */
  const seen = (i: number, px: number, py: number) => {
    const o = parse(walk.opening.at(i)!);
    const r = parse(walk.room.at(i)!);
    return [o.x + (r.x + px * r.sx) * o.sx, o.y + (r.y + py * r.sy) * o.sy];
  };
  const corner = [land.door.x - land.frame.x, land.door.y - land.frame.y] as const;

  it("starts as the door shows it, hover zoom included", () => {
    const o = parse(walk.opening[0]);
    expect([o.x, o.y, o.sx * vw, o.sy * vh].map(Math.round)).toEqual([900, 200, 400, 448]);
    const [x, y] = seen(0, ...corner);
    expect(x).toBeCloseTo(900 - 10, 4);
    expect(y).toBeCloseTo(200 - 15, 4);
  });
  it("ends with the room in its real place and the opening past the screen's edges", () => {
    const [x, y] = seen(-1, ...corner);
    expect(x).toBeCloseTo(land.door.x, 4);
    expect(y).toBeCloseTo(land.door.y, 4);
    const o = parse(walk.opening.at(-1)!);
    expect(Math.max(o.x, o.y)).toBeLessThan(0);
    expect(o.x + o.sx * vw).toBeGreaterThan(vw);
    expect(o.y + o.sy * vh).toBeGreaterThan(vh);
  });
  it("only ever moves forward", () => {
    for (let t = 0; t < 1; t += 0.05) expect(walkEase(t + 0.05)).toBeGreaterThan(walkEase(t));
    expect([walkEase(0), walkEase(1)]).toEqual([0, 1]);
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
    expect(canUncover(t, 699, 300, 5)).toBe(false);
    expect(canUncover(t, 1200, null, 5)).toBe(false);
    expect(canUncover(t, 900, 20, 1)).toBe(false);
    expect(canUncover(t, 700, 20, 2)).toBe(true);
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
