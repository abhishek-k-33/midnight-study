import { afterEach, describe, expect, it } from "vitest";
import {
  _setOpened,
  backTarget,
  isReturnEntry,
  readReturn,
  type BoardReturn,
  type Opened,
} from "@/components/chess/flip";

const ret = (over: Partial<BoardReturn> = {}): BoardReturn => ({
  square: "d1",
  offset: 120,
  size: "1440x900:false",
  entry: "room-key",
  at: Date.now(),
  ...over,
});
const opened = (over: Partial<Opened> = {}): Opened => ({
  slug: "vrt",
  pending: false,
  length: 3,
  ret: ret(),
  ...over,
});

afterEach(() => _setOpened(null));

describe("return to the board", () => {
  it("readReturn drops missing, broken and expired returns", () => {
    expect(readReturn(null)).toBeNull();
    expect(readReturn("{nope")).toBeNull();
    expect(readReturn(JSON.stringify({ square: 1 }))).toBeNull();
    const old = ret({ at: Date.now() - 31 * 60 * 1000 });
    expect(readReturn(JSON.stringify(old))).toBeNull();
    expect(readReturn(JSON.stringify(ret()))?.square).toBe("d1");
  });

  it("isReturnEntry: same history entry by key; without keys, a traversal just now", () => {
    expect(isReturnEntry(ret(), "room-key", Infinity)).toBe(true);
    expect(isReturnEntry(ret(), "other-key", 0)).toBe(false);
    expect(isReturnEntry(ret({ entry: "" }), "", 500)).toBe(true);
    expect(isReturnEntry(ret({ entry: "" }), "", 5000)).toBe(false);
  });

  it("Back to projects goes back only to the room entry the case study was opened from", () => {
    // Navigation API: the previous entry must be the saved room entry
    expect(backTarget("vrt", "room-key", 4, opened())).not.toBeNull();
    // after the skip link (#content) or another page, the previous entry is something else
    expect(backTarget("vrt", "book-key", 5, opened())).toBeNull();
    // another game, or nothing opened from the board in this tab
    expect(backTarget("ledger", "room-key", 4, opened())).toBeNull();
    expect(backTarget("vrt", "room-key", 4, null)).toBeNull();
  });

  it("without the Navigation API: only when the game's entry is the one entry added", () => {
    expect(backTarget("vrt", null, 4, opened())).not.toBeNull();
    // board → game → quick → game: two more entries
    expect(backTarget("vrt", null, 6, opened())).toBeNull();
    // the skip link added an entry
    expect(backTarget("vrt", null, 5, opened())).toBeNull();
  });
});

describe("book flight perspective", () => {
  it("liftPerspective keeps the upright lid inside the viewport, never flatter than the CSS value", async () => {
    const { liftPerspective } = await import("@/lib/room/shelf");
    // 1440×900: the spread is 1120×740, the lid 560 wide, 884px of room
    const p = liftPerspective(560, 740, 884);
    expect(p).toBeGreaterThan(2200);
    expect((740 * p) / (p - 560)).toBeLessThanOrEqual(884 + 1);
    // a tall window: the CSS 2200px already fits
    expect(liftPerspective(560, 740, 1064)).toBe(2200);
    // nothing to fit
    expect(liftPerspective(0, 740, 884)).toBe(2200);
    expect(liftPerspective(560, 900, 884)).toBe(2200);
  });
});
