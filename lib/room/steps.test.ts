import { describe, expect, it } from "vitest";
import { howNotes, howPrinciples, howSteps } from "@/content/how-i-work";
import {
  holdExit,
  SCAN_LEN,
  STEP_COUNT,
  STEP_LAND,
  scanAt,
  stepAt,
  stepKey,
  stepProgress,
  stepScrollY,
} from "./steps";

describe("holdExit: the pills and the screen fade as the hold leaves", () => {
  it("nothing fades while the hold is pinned", () => {
    expect(holdExit(-400, 900)).toEqual({ pills: 0, screen: 0 });
    expect(holdExit(0, 900)).toEqual({ pills: 0, screen: 0 });
  });
  it("the pills are gone after 0.15 screen, the monitor after 0.35", () => {
    const at = holdExit(0.15 * 900, 900);
    expect(at.pills).toBeCloseTo(1);
    expect(at.screen).toBeCloseTo(0.15 / 0.35);
    expect(holdExit(0.34 * 900, 900).screen).toBeLessThan(1);
    expect(holdExit(0.35 * 900, 900).screen).toBeCloseTo(1);
    expect(holdExit(5000, 900)).toEqual({ pills: 1, screen: 1 });
  });
});

describe("stepAt: hold progress → step", () => {
  it("splits the hold into five equal slots", () => {
    expect(stepAt(0)).toBe(0);
    expect(stepAt(0.19)).toBe(0);
    expect(stepAt(0.2)).toBe(1);
    expect(stepAt(0.45)).toBe(2);
    expect(stepAt(0.79)).toBe(3);
    expect(stepAt(0.8)).toBe(4);
  });
  it("holds the last step at the very end and clamps outside the hold", () => {
    expect(stepAt(1)).toBe(4);
    expect(stepAt(1.7)).toBe(4);
    expect(stepAt(-0.3)).toBe(0);
    expect(stepAt(Number.NaN)).toBe(0);
  });
});

describe("scanAt: the scan line during Design & Code", () => {
  it("is 0 before the step, 1 after it", () => {
    expect(scanAt(0)).toBe(0);
    expect(scanAt(0.39)).toBe(0);
    expect(scanAt(0.6)).toBe(1);
    expect(scanAt(1)).toBe(1);
  });
  it("sweeps through the start of the Design & Code slot", () => {
    const mid = (2 + SCAN_LEN / 2) / STEP_COUNT;
    expect(scanAt(mid)).toBeCloseTo(0.5, 5);
    expect(scanAt((2 + SCAN_LEN) / STEP_COUNT)).toBe(1);
  });
});

describe("stepProgress / stepScrollY: tab click → scroll", () => {
  it("lands every step inside its own slot (round trip)", () => {
    for (let k = 0; k < STEP_COUNT; k++) expect(stepAt(stepProgress(k))).toBe(k);
  });
  it("lands past the scan, so Design & Code shows the finished UI", () => {
    expect(STEP_LAND).toBeGreaterThan(SCAN_LEN);
    expect(scanAt(stepProgress(2))).toBe(1);
    expect(scanAt(stepProgress(1))).toBe(0);
  });
  it("clamps and rounds the step", () => {
    expect(stepProgress(-2)).toBe(stepProgress(0));
    expect(stepProgress(9)).toBe(stepProgress(4));
    expect(stepProgress(1.4)).toBe(stepProgress(1));
  });
  it("maps to page px within the hold", () => {
    expect(stepScrollY(0, 1000, 4000)).toBe(1000 + STEP_LAND * 800);
    expect(stepScrollY(4, 1000, 4000)).toBe(1000 + (4 + STEP_LAND) * 800);
    expect(stepScrollY(3, 500, -20)).toBe(500);
  });
});

describe("stepKey: tablist keyboard", () => {
  it("wraps with the arrow keys", () => {
    expect(stepKey("ArrowRight", 4)).toBe(0);
    expect(stepKey("ArrowLeft", 0)).toBe(4);
    expect(stepKey("ArrowDown", 1)).toBe(2);
    expect(stepKey("ArrowUp", 1)).toBe(0);
  });
  it("jumps with Home / End and ignores other keys", () => {
    expect(stepKey("Home", 3)).toBe(0);
    expect(stepKey("End", 1)).toBe(4);
    expect(stepKey("Enter", 2)).toBeNull();
    expect(stepKey("a", 2)).toBeNull();
  });
});

describe("How I work content", () => {
  it("has the five steps in order", () => {
    expect(howSteps.map((s) => s.word)).toEqual(["Listen", "Think", "Design & Code", "Ship", "Measure"]);
    expect(howSteps).toHaveLength(STEP_COUNT);
    expect(new Set(howSteps.map((s) => s.id)).size).toBe(STEP_COUNT);
  });
  it('has plain step names and text for "/" with no chess words', () => {
    expect(howSteps.map((s) => s.plainWord)).toEqual([
      "Listen",
      "Think",
      "Design & build",
      "Launch",
      "Measure",
    ]);
    const plain = howSteps.map((s) => `${s.plainWord} ${s.plainText}`).join(" ");
    expect(plain).not.toMatch(/opening|middlegame|endgame|queen|npm|docker|pull request/i);
  });
  it("crosses some notes out and measures every kept one", () => {
    expect(new Set(howNotes.map((n) => n.id)).size).toBe(howNotes.length);
    const notes: readonly { dropped?: boolean; result?: string }[] = howNotes;
    const dropped = notes.filter((n) => n.dropped);
    const kept = notes.filter((n) => !n.dropped);
    expect(dropped.length).toBeGreaterThan(0);
    expect(kept.length).toBeGreaterThan(0);
    expect(dropped.every((n) => !n.result)).toBe(true);
    expect(kept.every((n) => !!n.result)).toBe(true);
  });
  it("keeps sticky notes short enough to handwrite", () => {
    for (const n of howNotes) expect(n.text.length).toBeLessThanOrEqual(32);
  });
  it("has four principle cards", () => {
    expect(howPrinciples).toHaveLength(4);
  });
});
