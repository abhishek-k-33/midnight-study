/**
 * The picture in the door on "/" (design/plain/SPEC.md §6): a still of the Study's
 * hero. One place for what it shows, so the door transition can line the
 * picture up with the real room (doorEnd in ./passage.ts).
 */

/**
 * The part of the hero frame in the picture, in hero frame units (ROOM in
 * components/room/RoomArt.tsx, 1440 × 900). World units = these + FRAME
 * (lib/room/world.ts). tools/render-door.cjs reads it: after a change here, or in
 * the room's art, run that script again.
 */
export const DOOR_CROP = { x: 768, y: 98, w: 672, h: 752 } as const;

/** The two exports (assets/room/door-<width>), both the shape of DOOR_CROP. */
export const DOOR_SIZES = [
  { width: 840, height: 940 },
  { width: 300, height: 336 },
] as const;
