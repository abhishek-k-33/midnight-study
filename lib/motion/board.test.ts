import { describe, expect, it } from "vitest";
import { BOARD_RUNS, restIterations } from "./board";

describe("restIterations (header board: finish the current cycle, then rest)", () => {
  it("keeps the load-time runs while they are still going", () => {
    expect(restIterations(0, 3000)).toBe(BOARD_RUNS);
    expect(restIterations(4500, 3000)).toBe(3);
    expect(restIterations(9000, 3000)).toBe(3);
  });
  it("rounds up to the end of the cycle in progress after that", () => {
    expect(restIterations(9001, 3000)).toBe(4);
    expect(restIterations(10500, 3000)).toBe(4);
    expect(restIterations(12000, 3000)).toBe(4);
    expect(restIterations(31234, 3000)).toBe(11);
  });
  it("falls back to the load-time runs on odd input", () => {
    expect(restIterations(NaN, 3000)).toBe(3);
    expect(restIterations(5000, 0)).toBe(3);
    expect(restIterations(-5, 3000)).toBe(3);
  });
});
