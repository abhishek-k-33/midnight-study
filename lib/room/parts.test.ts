import { describe, expect, it } from "vitest";
import { overlaps, PART_BOXES, partsIn, type Box } from "./parts";
import { BOOKSHELF, CORK, CORK_FRAME, FRAME, MON_CROP, sceneDef, TABLE_SEAT } from "./world";

const inside = (outer: Box, x: number, y: number, w = 0, h = 0) =>
  x >= outer[0] && y >= outer[1] && x + w <= outer[0] + outer[2] && y + h <= outer[1] + outer[3];

describe("partsIn: what a stack vignette draws besides the wall and the hero frame", () => {
  it("Contact: only the envelope", () => {
    expect(partsIn(sceneDef("contact").crop!)).toEqual(["sc-envelope"]);
  });

  it("How I work's monitor: nothing else", () => {
    expect(partsIn(MON_CROP)).toEqual([]);
  });

  it("a crop of the whole world: every piece, in drawing order", () => {
    expect(partsIn([0, -360, 2880, 2160])).toEqual(Object.keys(PART_BOXES));
  });

  it("each scene's own crop finds its own piece", () => {
    expect(partsIn(sceneDef("about").crop!)).toContain("sc-shelf");
    expect(partsIn(sceneDef("work").crop!)).toContain("sc-table");
  });

  it("the boxes hold the pieces where world.ts puts them", () => {
    const { x, y, w, h } = BOOKSHELF;
    expect(inside(PART_BOXES["sc-shelf"], x, y, w, h)).toBe(true);
    const f = CORK_FRAME;
    expect(inside(PART_BOXES["sc-cork"], CORK.x - f, CORK.y - f, CORK.w + 2 * f, CORK.h + 2 * f)).toBe(true);
    expect(inside(PART_BOXES["sc-table"], TABLE_SEAT.x, TABLE_SEAT.y)).toBe(true);
  });
});

describe("overlaps", () => {
  it("touching edges do not count", () => {
    expect(overlaps([0, 0, 10, 10], [10, 0, 10, 10])).toBe(false);
    expect(overlaps([0, 0, 10, 10], [9, 9, 10, 10])).toBe(true);
    expect(overlaps([FRAME.x, FRAME.y, FRAME.w, FRAME.h], [0, 0, 100, 100])).toBe(false);
  });
});
