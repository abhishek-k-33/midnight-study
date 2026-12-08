import { describe, expect, it } from "vitest";
import { rng, wellipse, wob, wrect } from "./wobble";

describe("room wobble", () => {
  it("is deterministic for the same seed", () => {
    expect(wrect(10, 10, 200, 100, 8, 42)).toBe(wrect(10, 10, 200, 100, 8, 42));
    expect(wellipse(50, 50, 30, 40, 7)).toBe(wellipse(50, 50, 30, 40, 7));
  });

  it("changes with the seed", () => {
    expect(wrect(10, 10, 200, 100, 8, 1)).not.toBe(wrect(10, 10, 200, 100, 8, 2));
  });

  it("keeps every vertex within the jitter amplitude", () => {
    const d = wob(
      [
        [0, 0],
        [10, 0],
        [10, 10],
      ],
      3,
      { amp: 0.6, minBend: 1000, closed: false },
    );
    const nums = d.match(/-?\d+(\.\d+)?/g)!.map(Number);
    expect(nums).toHaveLength(6);
    const expected = [0, 0, 10, 0, 10, 10];
    nums.forEach((n, i) => expect(Math.abs(n - expected[i])).toBeLessThanOrEqual(0.65));
  });

  it("produces closed and open paths", () => {
    const pts = [
      [0, 0],
      [100, 0],
      [100, 100],
    ] as const;
    expect(wob(pts, 1)).toMatch(/Z$/);
    expect(wob(pts, 1, { closed: false })).not.toMatch(/Z$/);
  });

  it("rng stays in [0, 1)", () => {
    const r = rng(9);
    for (let i = 0; i < 500; i++) {
      const v = r();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});
