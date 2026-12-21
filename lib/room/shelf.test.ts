import { describe, expect, it } from "vitest";
import {
  BOOK_STATE_KEY,
  bookFromState,
  chapterWord,
  flightFrom,
  READING_SIZE,
  readingProgress,
  roman,
  SBR_SIZE,
  shelfKey,
  spineSize,
} from "./shelf";
import { SHELF_ROW_H, SHELF_SEAT, SHELF_BOARDS, SHELF_INNER, BOOKSHELF, sceneDef } from "./world";

describe("shelf geometry", () => {
  it("the top compartment is the tall one and every spine fits in it, with room to lift", () => {
    expect(SHELF_ROW_H).toBe(200);
    const all = [0, 1, 2, 3, 4, 5].map(spineSize).concat(READING_SIZE, SBR_SIZE);
    for (const s of all) expect(s.h).toBeLessThanOrEqual(SHELF_ROW_H - 14);
  });
  it("boards go down the case in order and the last one sits on its bottom", () => {
    expect([...SHELF_BOARDS]).toEqual([...SHELF_BOARDS].sort((a, b) => a - b));
    expect(SHELF_BOARDS[SHELF_BOARDS.length - 1] + 14).toBeLessThanOrEqual(BOOKSHELF.y + BOOKSHELF.h);
  });
  it("the seat is the top board, centred across the inside of the case", () => {
    expect(SHELF_SEAT).toEqual({ x: SHELF_INNER.x + SHELF_INNER.w / 2, y: SHELF_BOARDS[0], w: 384 });
    const key = sceneDef("about").key;
    expect("seat" in key && key.seat).toEqual(SHELF_SEAT);
  });
  it("spine sizes are stable and cycle past the table", () => {
    expect(spineSize(0)).toEqual(spineSize(6));
    expect(spineSize(-1)).toEqual(spineSize(5));
    expect(SBR_SIZE.w).toBeLessThan(spineSize(0).w);
  });
});

describe("shelfKey: roving focus along the shelf", () => {
  it("steps and wraps with Left/Right", () => {
    expect(shelfKey("ArrowRight", 0, 6)).toBe(1);
    expect(shelfKey("ArrowRight", 5, 6)).toBe(0);
    expect(shelfKey("ArrowLeft", 0, 6)).toBe(5);
  });
  it("jumps with Home/End", () => {
    expect(shelfKey("Home", 3, 6)).toBe(0);
    expect(shelfKey("End", 1, 6)).toBe(5);
  });
  it("leaves Up/Down, Tab and letters to the page", () => {
    for (const k of ["ArrowUp", "ArrowDown", "Tab", "a", "Enter", " "]) expect(shelfKey(k, 2, 6)).toBeNull();
    expect(shelfKey("ArrowRight", 0, 0)).toBeNull();
  });
});

describe("bookFromState: the history entry of an open book", () => {
  const ids = ["origins", "reading"];
  it("reads our key", () => {
    expect(bookFromState({ [BOOK_STATE_KEY]: "origins", __NA: true }, ids)).toBe("origins");
  });
  it("ignores other entries and unknown books", () => {
    expect(bookFromState(null, ids)).toBeNull();
    expect(bookFromState("origins", ids)).toBeNull();
    expect(bookFromState({ __NA: true }, ids)).toBeNull();
    expect(bookFromState({ [BOOK_STATE_KEY]: "gone" }, ids)).toBeNull();
    expect(bookFromState({ [BOOK_STATE_KEY]: 3 }, ids)).toBeNull();
  });
});

describe("flightFrom: the closed book's start keyframe", () => {
  const spine = { left: 300, top: 400, width: 60, height: 230 };
  const cover = { left: 720, top: 100, width: 500, height: 690 };
  it("puts the cover's left-middle point on the spine's centre", () => {
    const f = flightFrom(spine, cover);
    expect(cover.left + f.x).toBe(spine.left + spine.width / 2);
    expect(cover.top + cover.height / 2 + f.y).toBe(spine.top + spine.height / 2);
  });
  it("scales the cover to the spine's height, and the depth to the spine's width", () => {
    const f = flightFrom(spine, cover);
    expect(cover.height * f.scale).toBeCloseTo(spine.height);
    expect(f.thick * f.scale).toBeCloseTo(spine.width);
  });
  it("in perspective: the turned spine, thick/2 behind the stage, is projected exactly onto the spine", () => {
    const view = { perspective: 3150, originX: 713, originY: 450 };
    const f = flightFrom(spine, cover, view);
    // project the spine face's centre and size the way the stage does (depth -thick/2, about the origin)
    const k = view.perspective / (view.perspective + f.thick / 2);
    const cx = cover.left + f.x,
      cy = cover.top + cover.height / 2 + f.y;
    expect(view.originX + (cx - view.originX) * k).toBeCloseTo(spine.left + spine.width / 2);
    expect(view.originY + (cy - view.originY) * k).toBeCloseTo(spine.top + spine.height / 2);
    expect(cover.height * f.scale * k).toBeCloseTo(spine.height);
    expect(f.thick * f.scale * k).toBeCloseTo(spine.width);
    // seen head-on (the spine at the origin) nothing moves
    const head = flightFrom(spine, cover, { perspective: 3150, originX: 330, originY: 515 });
    expect(cover.left + head.x).toBeCloseTo(spine.left + spine.width / 2);
  });
  it("survives an empty cover rect", () => {
    const f = flightFrom(spine, { left: 0, top: 0, width: 0, height: 0 });
    expect(Number.isFinite(f.scale) && Number.isFinite(f.thick)).toBe(true);
  });
});

describe("words and numbers on the pages", () => {
  it("chapter words, then digits", () => {
    expect(chapterWord(1)).toBe("One");
    expect(chapterWord(4)).toBe("Four");
    expect(chapterWord(13)).toBe("13");
  });
  it("roman numerals", () => {
    expect([1, 2, 3, 4, 9, 14, 40, 1994].map(roman)).toEqual([
      "I",
      "II",
      "III",
      "IV",
      "IX",
      "XIV",
      "XL",
      "MCMXCIV",
    ]);
    expect(roman(0)).toBe("0");
    expect(roman(2.5)).toBe("2.5");
  });
  it("reading progress is clamped", () => {
    expect(readingProgress(214, 380)).toBeCloseTo(0.563, 3);
    expect(readingProgress(500, 380)).toBe(1);
    expect(readingProgress(10, 0)).toBe(0);
  });
});
