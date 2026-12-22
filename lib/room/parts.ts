/**
 * Which pieces of the drawn room a cropped view of it needs (stack vignettes).
 *
 * The wall and the hero frame are behind every crop, so a vignette always draws
 * them. The other pieces stand in their own corner of the 2880 × 1800 world: a
 * crop that does not reach one leaves its <use> out (components/room/WorldArt.tsx),
 * so phones never copy, style or cull art they cannot show.
 *
 * Boxes are world units [x, y, w, h], a little larger than the drawing (its
 * shadow and outline included). Move or grow a piece in WorldArt: check its box.
 */

export type Box = readonly [number, number, number, number];

export const PART_BOXES = {
  "sc-shelf": [110, 510, 590, 770],
  "sc-floor": [880, 1160, 500, 120],
  "sc-cork": [860, -220, 650, 610],
  "sc-table": [2270, 1120, 660, 170],
  "sc-envelope": [2040, 620, 130, 90],
} as const satisfies Record<string, Box>;

export type PartId = keyof typeof PART_BOXES;

export const overlaps = (a: Box, b: Box) =>
  a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];

/** The pieces a crop shows, in drawing order. */
export function partsIn(crop: Box): PartId[] {
  return (Object.keys(PART_BOXES) as PartId[]).filter((id) => overlaps(crop, PART_BOXES[id]));
}
