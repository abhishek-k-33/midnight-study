/**
 * The header's running chessboard (DESIGN.md §5.1; app/styles/header.css
 * `board-run`): it runs BOARD_RUNS cycles on load, then rests (WCAG 2.2.2: no
 * motion that goes on for more than 5s). It runs again while the header is
 * hovered or holds focus; when that ends, it finishes the cycle it is in, so it
 * always rests on a whole period (the pattern then looks exactly as at rest:
 * no jump).
 */

/** Cycles on load; must match `animation-iteration-count` in header.css. */
export const BOARD_RUNS = 3;

/**
 * How many iterations the animation should have so it stops at the end of the
 * cycle it is in at `time` ms (never fewer than the load-time runs).
 */
export function restIterations(time: number, duration: number, runs = BOARD_RUNS): number {
  if (!(duration > 0) || !Number.isFinite(time) || time <= 0) return runs;
  return Math.max(runs, Math.ceil(time / duration));
}
