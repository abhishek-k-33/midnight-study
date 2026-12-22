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
  /** the night fades in */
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

/** Reduced motion: the night only, no growing picture. */
export function timesFor(way: Way, reduced: boolean): Times {
  const limit = way === "door" ? 2500 : 1500;
  if (reduced) return { cover: 150, push: 170, arrive: 170, out: 150, limit };
  return way === "door"
    ? { cover: 260, push: 280, arrive: 820, out: 240, limit }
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

/** Where the Study shows the part of the room in the door's picture, with the hero at rest (px). */
export function doorEnd(vw: number, vh: number): Box {
  const v = viewFor(HERO_REST, vw, vh);
  return {
    x: (FRAME.x + DOOR_CROP.x) * v.S + v.tx,
    y: (FRAME.y + DOOR_CROP.y) * v.S + v.ty,
    w: DOOR_CROP.w * v.S,
    h: DOOR_CROP.h * v.S,
  };
}

/** The transform (origin top left) that puts something laid out at `box` onto `on`. */
export const onto = (box: Box, on: Box) =>
  `translate(${on.x - box.x}px, ${on.y - box.y}px) scale(${on.w / box.w}, ${on.h / box.h})`;
