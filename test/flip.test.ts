import { afterEach, describe, expect, it, vi } from "vitest";
import {
  _setOpened,
  backAction,
  backTarget,
  isReturnEntry,
  planBack,
  previousPath,
  readReturn,
  resetLeaving,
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

describe("back from a case study", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("flips when opened from the board, whatever came before", () => {
    expect(backAction(ret(), "/study")).toBe("flip");
    expect(backAction(ret(), null)).toBe("flip");
  });

  it('otherwise goes back in history only to "/" or /study', () => {
    expect(backAction(null, "/")).toBe("history");
    expect(backAction(null, "/study")).toBe("history");
    expect(backAction(null, "/work/ledger-api")).toBe("link");
    expect(backAction(null, "/admin")).toBe("link");
    expect(backAction(null, null)).toBe("link");
  });

  it("previousPath reads the entry before this one, without its hash or query", () => {
    const at = (index: number) => ({
      navigation: {
        currentEntry: { key: "k", index, url: "http://x/work/vrt" },
        entries: () => [
          { key: "a", index: 0, url: "http://x/?a=1#q-work" },
          { key: "b", index: 1, url: "http://x/study#work" },
          { key: "k", index: 2, url: "http://x/work/vrt" },
        ],
      },
    });
    vi.stubGlobal("window", at(1));
    expect(previousPath()).toBe("/");
    vi.stubGlobal("window", at(2));
    expect(previousPath()).toBe("/study");
    vi.stubGlobal("window", at(0));
    expect(previousPath()).toBeNull();
    vi.stubGlobal("window", {});
    expect(previousPath()).toBeNull();
  });

  /** a case study on screen, with `prev` as the entry before it */
  const show = (prev: { key: string; url: string }, pathname = "/work/vrt") =>
    vi.stubGlobal("window", {
      location: { pathname },
      history: { length: 4 },
      navigation: {
        currentEntry: { key: "book", index: 1, url: `http://x${pathname}` },
        entries: () => [
          { ...prev, index: 0 },
          { key: "book", index: 1, url: `http://x${pathname}` },
        ],
      },
    });
  const home = { key: "home", url: "http://x/" };
  const room = { key: "room-key", url: "http://x/study" };

  it("history: a second click while leaving is ignored; showing the page again or 3s resets it", () => {
    resetLeaving();
    show(home);
    expect(planBack("vrt", 1000)).toEqual({ to: "history" });
    expect(planBack("vrt", 1100)).toEqual({ to: "ignore" });
    expect(planBack("vrt", 3900)).toEqual({ to: "ignore" });
    expect(planBack("vrt", 4000)).toEqual({ to: "history" });
    expect(planBack("vrt", 4100)).toEqual({ to: "ignore" });
    resetLeaving();
    expect(planBack("vrt", 4200)).toEqual({ to: "history" });
    resetLeaving();
  });

  it("flip: the same guard", () => {
    resetLeaving();
    _setOpened(opened());
    show(room);
    expect(planBack("vrt", 1000)).toMatchObject({ to: "flip", ret: { square: "d1" } });
    expect(planBack("vrt", 1100)).toEqual({ to: "ignore" });
    resetLeaving();
    expect(planBack("vrt", 1200)).toMatchObject({ to: "flip" });
    resetLeaving();
  });

  it("the URL already moved on: ignored first, then a plain link, never a second step back", () => {
    resetLeaving();
    show(home);
    expect(planBack("vrt", 1000)).toEqual({ to: "history" });
    show(home, "/");
    expect(planBack("vrt", 1100)).toEqual({ to: "ignore" });
    expect(planBack("vrt", 9000)).toEqual({ to: "link" });
    resetLeaving();
  });

  it("a plain link does not start leaving, so it is never blocked", () => {
    resetLeaving();
    show({ key: "x", url: "http://x/work/ankur" });
    expect(planBack("vrt", 1000)).toEqual({ to: "link" });
    expect(planBack("vrt", 1001)).toEqual({ to: "link" });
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
