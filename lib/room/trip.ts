/**
 * Trips (DESIGN.md §8.3): a jump to a far scene (the header, keyboard focus)
 * moves the camera straight there by time, instead of replaying every scene on
 * the way. The page scroll jumps once, while no text is showing.
 *
 * Pure functions and the request event only: unit-tested in trip.test.ts, run
 * by RoomMotion, asked for by HashLink.
 */

import { clamp01 } from "./world";

/** The old text is gone, and the page scroll jumps, this long after the start. */
export const JUMP_MS = 180;
/** The new text comes in over the end of the trip. */
export const TEXT_IN_MS = 320;
/** The visitor takes over: a trip past its jump ends within this, one before it goes back in this. */
export const HURRY_MS = 250;
/** … and the old text is back in this. */
export const TEXT_BACK_MS = 150;
/** The longest frame the camera follows (a long task must not make it leap). */
export const MAX_FRAME_MS = 50;

/** Length of a trip from the distance the view's centre travels, world units. */
export const tripMs = (distance: number) => Math.min(900, Math.max(650, 500 + 0.3 * distance));

/**
 * A trip, or today's glide? `from` / `to`: scene indexes; `distance`: page
 * scroll px; `unit`: one screen of scene length (sceneUnit).
 */
export const isTrip = (from: number, to: number, distance: number, unit: number) =>
  Math.abs(to - from) >= 2 || Math.abs(distance) > 2.5 * unit;

/** How far the new text is in (0..1) at `ms` of a trip of `total` ms: never before the jump. */
export function textIn(ms: number, total: number) {
  const start = Math.max(JUMP_MS, total - TEXT_IN_MS);
  return clamp01((ms - start) / (total - start));
}

/**
 * The camera's light scrub on top of Lenis, by time: the same on every screen
 * (84ms = the old 18% per frame at 60 Hz).
 */
export const followStep = (cur: number, target: number, dt: number) =>
  cur + (target - cur) * (1 - Math.exp(-Math.min(dt, MAX_FRAME_MS) / 84));

/**
 * Did the page get to a scene by itself? Focusing an element also makes the
 * browser scroll to it, just before or just after `focusin`: from out of reach
 * of the scene (`range`: its settled scroll range, ± one viewport) to within it.
 */
export function broughtThere(from: number, y: number, range: readonly [number, number], vh: number) {
  const near = (v: number) => v > range[0] - vh && v < range[1] + vh;
  return near(y) && !near(from);
}

/** Sent on every in-page link click: whatever is about to leave the room (a case study opening) stops. */
export const NAV_EVENT = "room:nav";

/** Asks the room for a trip. Cancelled (preventDefault) = the room is doing it. */
export const TRIP_EVENT = "room:trip";
export interface TripRequest {
  /** the scene id */
  id: string;
  /** where the page scroll should land, px */
  y: number;
  /** false: the focus stays where it is (the logo) */
  focus?: boolean;
}

/** False when nobody takes it (not the camera room, or a short way): glide instead. */
export const askTrip = (detail: TripRequest) =>
  !window.dispatchEvent(new CustomEvent<TripRequest>(TRIP_EVENT, { detail, cancelable: true }));

/**
 * No trip while the board lands after a case study: ChessBoard places the page
 * over its first few frames, then the flip aims at where the board stands.
 */
let held = false;
export const holdTrips = (on: boolean) => {
  held = on;
};
export const tripsHeld = () => held;
