/**
 * Going between "/" and the Study (design/transitions/SPEC.md §4 and §5): the times,
 * where the door's picture lands, and what a break (Escape, Back) does. Pure functions
 * only: unit-tested in passage.test.ts, run by components/chrome/passage.ts.
 */

import { FRAME, HERO_REST, viewFor } from "@/lib/room/world";
import { DOOR_CROP } from "./door";

/** `door`: the picture in the door grows into the room (when it is in sight, else `fade`); `fade`: a short fade through the night. */
export type Way = "door" | "fade";

/** All times in ms from the click, but `cover` and `out`, which are lengths. */
export interface Times {
  /** the night fades in (the door needs none: a copy of the page covers it at once) */
  cover: number;
  /** the page is covered (20ms spare for a late frame): change page */
  push: number;
  /** nothing is uncovered before this (the picture has landed) */
  arrive: number;
  /** the layers fade out */
  out: number;
  /** the layers are gone by now, whatever happened */
  limit: number;
}

/** Reduced motion: the night only, no opening door. */
export function timesFor(way: Way, reduced: boolean): Times {
  const limit = way === "door" ? 2500 : 1500;
  if (reduced) return { cover: 150, push: 170, arrive: 170, out: 150, limit };
  return way === "door"
    ? { cover: 0, push: 120, arrive: 700, out: 220, limit }
    : { cover: 160, push: 180, arrive: 180, out: 240, limit };
}

/** A cancelled way in: the picture is back in the door after this. */
export const CANCEL_MS = 200;
/** The new page stands still for this many frames before it is uncovered. */
export const STILL_FRAMES = 2;
/** … but a visitor who already scrolls it does not wait longer than this for it to stop. */
export const STILL_MS = 400;

/** Time to uncover the new page? `readyMs`: how long it has been ready, null = not yet. */
export const canUncover = (t: Times, ms: number, readyMs: number | null, still: number) =>
  ms >= t.arrive && readyMs !== null && (still >= STILL_FRAMES || readyMs >= STILL_MS);

/**
 * Escape or Back: before the page change both cancel it; after it Back only takes the
 * layers away and Escape does nothing.
 */
export function onBreak(by: "escape" | "back", pushed: boolean): "cancel" | "drop" | "ignore" {
  if (!pushed) return "cancel";
  return by === "back" ? "drop" : "ignore";
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Landing {
  /** the whole hero frame (the still, assets/room/hero-1920), which always covers the screen */
  frame: Box;
  /** the part of it in the door's picture */
  door: Box;
}

/** Where the Study shows the room with the hero at rest (px). */
export function landing(vw: number, vh: number): Landing {
  const v = viewFor(HERO_REST, vw, vh);
  const at = (x: number, y: number, w: number, h: number): Box => ({
    x: (FRAME.x + x) * v.S + v.tx,
    y: (FRAME.y + y) * v.S + v.ty,
    w: w * v.S,
    h: h * v.S,
  });
  return { frame: at(0, 0, FRAME.w, FRAME.h), door: at(DOOR_CROP.x, DOOR_CROP.y, DOOR_CROP.w, DOOR_CROP.h) };
}

/** A box scaled around a point inside it (px from its corner): the door's picture on hover. */
export const zoomed = (b: Box, zoom: number, ox: number, oy: number): Box => ({
  x: b.x + ox * (1 - zoom),
  y: b.y + oy * (1 - zoom),
  w: b.w * zoom,
  h: b.h * zoom,
});

const mix = (a: Box, b: Box, e: number): Box => ({
  x: a.x + (b.x - a.x) * e,
  y: a.y + (b.y - a.y) * e,
  w: a.w + (b.w - a.w) * e,
  h: a.h + (b.h - a.h) * e,
});
/** Slow away from the door, quick through it, soft at the end. */
export const walkEase = (t: number) => {
  const s = t ** 0.8;
  return s * s * (3 - 2 * s);
};
const WALK_FRAMES = 48;

/**
 * Walking in, as keyframes for two nested elements: the opening (a screen-sized box that
 * clips, laid out at 0,0) and the room in it (frame-sized, at 0,0). Transforms only, so
 * the compositor runs them while the page is busy; the room's undo the opening's, hence
 * many keyframes instead of an easing.
 */
export function walkIn(
  from: { opening: Box; picture: Box; radius: number },
  land: Landing,
  vw: number,
  vh: number,
) {
  // where the whole room is while the door shows its part of it
  const kx = from.picture.w / land.door.w;
  const ky = from.picture.h / land.door.h;
  const far: Box = {
    x: from.picture.x - (land.door.x - land.frame.x) * kx,
    y: from.picture.y - (land.door.y - land.frame.y) * ky,
    w: land.frame.w * kx,
    h: land.frame.h * ky,
  };
  // the round corners grow with the box: it ends just outside the screen, so they are out of sight
  const rx = (from.radius * vw) / from.opening.w;
  const ry = (from.radius * vh) / from.opening.h;
  const full: Box = { x: -rx / 2, y: -ry / 2, w: vw + rx, h: vh + ry };
  const opening: string[] = [];
  const room: string[] = [];
  for (let i = 0; i <= WALK_FRAMES; i++) {
    const e = walkEase(i / WALK_FRAMES);
    const o = mix(from.opening, full, e);
    const p = mix(far, land.frame, e);
    const sx = o.w / vw;
    const sy = o.h / vh;
    opening.push(`translate(${o.x}px, ${o.y}px) scale(${sx}, ${sy})`);
    room.push(
      `translate(${(p.x - o.x) / sx}px, ${(p.y - o.y) / sy}px) scale(${p.w / land.frame.w / sx}, ${p.h / land.frame.h / sy})`,
    );
  }
  return { opening, room, radius: `${rx}px ${rx}px 0 0 / ${ry}px ${ry}px 0 0` };
}
