import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/*
 * F1 regression: a nav glide must never start before the router has pushed the
 * #hash entry. The browser saves the scroll position of the entry being left at
 * the moment of the push, so a glide that ran early (a slow, busy page) became
 * that entry's Back position (Back → Back landed on About instead of y≈460).
 */

let now = 0;
let frames: Array<() => void> = [];
const loc = { hash: "", href: "http://x/" };

beforeEach(() => {
  now = 0;
  frames = [];
  loc.hash = "";
  loc.href = "http://x/";
  vi.stubGlobal("location", loc);
  vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} });
  vi.stubGlobal("document", { getElementById: () => null });
  vi.stubGlobal("performance", { now: () => now });
  vi.stubGlobal("requestAnimationFrame", (f: () => void) => frames.push(f));
  vi.stubGlobal("cancelAnimationFrame", () => {});
});
afterEach(() => vi.unstubAllGlobals());

/** run the queued frames, `ms` apart, for `total` ms */
function runFrames(total: number, ms = 16) {
  const end = now + total;
  while (now < end && frames.length) {
    now += ms;
    const f = frames.splice(0);
    f.forEach((g) => g());
  }
}

describe("afterHash", () => {
  it("waits for the router's push however long it takes, then glides", async () => {
    const { afterHash } = await import("@/components/chrome/HashLink");
    const fn = vi.fn();
    afterHash("about", fn);
    runFrames(15000);
    expect(fn).not.toHaveBeenCalled();
    loc.hash = "#about";
    loc.href = "http://x/#about";
    runFrames(32);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("gives up without gliding when another navigation lands instead", async () => {
    const { afterHash } = await import("@/components/chrome/HashLink");
    const fn = vi.fn();
    afterHash("about", fn);
    runFrames(500);
    loc.href = "http://x/work/vrt";
    runFrames(32);
    expect(fn).not.toHaveBeenCalled();
    expect(frames.length).toBe(0);
  });

  it("gives up without gliding if nothing lands for a minute", async () => {
    const { afterHash } = await import("@/components/chrome/HashLink");
    const fn = vi.fn();
    afterHash("about", fn);
    runFrames(61000, 100);
    expect(fn).not.toHaveBeenCalled();
    expect(frames.length).toBe(0);
  });
});
