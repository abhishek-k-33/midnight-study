import { describe, expect, it } from "vitest";
import { putBack, remember, type Place } from "./place";

const at = (y: number, width = 1440, height = 9000): Place => ({ y, width, height });

describe("putBack", () => {
  it("returns to the remembered scroll", () => {
    expect(putBack(at(3440), at(4140))).toBe(3440);
    expect(putBack(at(0), at(500))).toBe(0);
  });
  it("does nothing when the page is already there", () => {
    expect(putBack(at(3440), at(3440.6))).toBeNull();
  });
  it("leaves another layout alone (a resize, a mode switch)", () => {
    expect(putBack(at(3440), at(4140, 1024))).toBeNull();
    expect(putBack(at(3440), at(4140, 1440, 7000))).toBeNull();
  });
});

describe("remember", () => {
  it("keeps the newest entries, and a visit makes an entry new again", () => {
    const m = new Map<string, Place>();
    remember(m, "a", at(1), 2);
    remember(m, "b", at(2), 2);
    remember(m, "a", at(3), 2);
    remember(m, "c", at(4), 2);
    expect([...m.keys()]).toEqual(["a", "c"]);
    expect(m.get("a")?.y).toBe(3);
  });
});
