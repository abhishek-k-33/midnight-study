/**
 * The How I work stepper (DESIGN.md §5.14, §8.3): scroll progress through the
 * pinned hold → which step is shown, and back (a tab click → where to scroll).
 *
 * `f` is progress through the hold, 0 (the section top reaches the top of the
 * screen) … 1 (the hold is about to scroll away). The hold is split into equal
 * slots, one per step. Each step's own animation runs in the first part of its
 * slot; the rest is "settled" time for reading (§4.4).
 *
 * Pure functions only: unit-tested in steps.test.ts, used by RoomMotion and StepTabs.
 */

import { clamp01 } from "./world";

export const STEP_COUNT = 5;
/** The Design & Code step: the scan line sweeps the monitor during it. */
export const SCAN_STEP = 2;
/** How much of its slot the scan line takes (it is done well before a tab click lands, see STEP_LAND). */
export const SCAN_LEN = 0.45;
/** Where in its slot a tab click lands: past the step's own animation, before the next step. */
export const STEP_LAND = 0.55;

/** Progress through the hold → the step on screen (0 … n−1). */
export function stepAt(f: number, n = STEP_COUNT): number {
  if (!Number.isFinite(f)) return 0;
  return Math.min(n - 1, Math.floor(clamp01(f) * n));
}

/** The scan line (0 = wireframe … 1 = finished UI), scrubbed through the start of the Design & Code slot. */
export function scanAt(f: number, n = STEP_COUNT): number {
  if (!Number.isFinite(f)) return 0;
  return clamp01((clamp01(f) * n - SCAN_STEP) / SCAN_LEN);
}

/** The pills are gone this far (screens) after the hold unpins: they scroll over the monitor. */
export const PILLS_OUT = 0.15;
/** … the monitor's screen and its notes by this far: the camera still rests on them. */
export const SCREEN_OUT = 0.35;

/** How far the pills and the screen have faded (0..1), `past` px after the hold unpinned. */
export const holdExit = (past: number, vh: number) => ({
  pills: clamp01(past / (PILLS_OUT * vh)),
  screen: clamp01(past / (SCREEN_OUT * vh)),
});

/** Step → progress through the hold where that step is settled (what a tab click scrolls to). */
export function stepProgress(step: number, n = STEP_COUNT): number {
  const k = Math.min(n - 1, Math.max(0, Math.round(step)));
  return (k + STEP_LAND) / n;
}

/**
 * Step → page scroll position, px. `top`: the hold's track top (page px);
 * `span`: how far the hold scrolls while pinned (track height − viewport height).
 */
export function stepScrollY(step: number, top: number, span: number, n = STEP_COUNT): number {
  return top + stepProgress(step, n) * Math.max(0, span);
}

/** Roving focus in the tablist (APG tabs): arrow keys wrap, Home/End jump. null = not a tablist key. */
export function stepKey(key: string, at: number, n = STEP_COUNT): number | null {
  switch (key) {
    case "ArrowRight":
    case "ArrowDown":
      return (at + 1) % n;
    case "ArrowLeft":
    case "ArrowUp":
      return (at - 1 + n) % n;
    case "Home":
      return 0;
    case "End":
      return n - 1;
    default:
      return null;
  }
}
