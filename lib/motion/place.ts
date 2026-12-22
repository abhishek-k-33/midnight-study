/**
 * Where a page stood on a history entry (components/chrome/KeepPlace.tsx).
 * Pure: unit-tested in place.test.ts.
 */
export interface Place {
  y: number;
  /** the layout it was measured in: after a resize or a mode switch `y` is another spot */
  width: number;
  height: number;
}

/** Entries remembered at most; the oldest go first. */
export const PLACES_MAX = 50;

export function remember(places: Map<string, Place>, key: string, place: Place, max = PLACES_MAX) {
  places.delete(key);
  places.set(key, place);
  for (const old of places.keys()) {
    if (places.size <= max) break;
    places.delete(old);
  }
}

/** The scroll to go back to, or null: already there, or the layout has changed. */
export function putBack(saved: Place, now: Place): number | null {
  if (saved.width !== now.width || Math.abs(saved.height - now.height) > 2) return null;
  return Math.abs(saved.y - now.y) > 1 ? saved.y : null;
}
