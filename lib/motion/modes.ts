/**
 * The three motion modes (DESIGN.md §4.4, §8.3, §8.7). One source of truth:
 * MotionProvider resolves the mode from these queries and every component reads
 * it from there (`useMotion()`), never from its own matchMedia.
 *
 * CSS cannot import these strings, so app/styles/room.css repeats CAMERA_QUERY
 * verbatim (search for "CAMERA_QUERY"). Keep the two in sync.
 *
 *  - camera  : desktop. One room, the camera travels between scenes on scroll; Lenis smooths the wheel.
 *  - stack   : phone / tablet / touch / short windows. The vertical walk: each scene is a cropped vignette.
 *  - reduced : prefers-reduced-motion. A static normal page (the stack layout), native scroll, nothing scrubbed.
 */
export type MotionMode = "camera" | "stack" | "reduced";

export const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";
export const WIDE_QUERY = "(min-width: 64rem) and (min-height: 40rem) and (pointer: fine)";
/** = WIDE_QUERY and not reduced. */
export const CAMERA_QUERY = `${WIDE_QUERY} and (prefers-reduced-motion: no-preference)`;

export function resolveMode(reduced: boolean, wide: boolean): MotionMode {
  if (reduced) return "reduced";
  return wide ? "camera" : "stack";
}
