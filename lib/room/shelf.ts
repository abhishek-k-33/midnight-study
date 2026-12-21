/**
 * The About bookshelf (DESIGN.md §5.10): spine sizes, keyboard roving, the
 * history entry an open book adds, and the maths of the open/close flight.
 *
 * Sizes are in "book units" (bu): in camera mode 1 bu = 1 world unit of the
 * drawn shelf (the top compartment is SHELF_ROW_H = 200 units tall and 384
 * wide); stack mode sets its own px per bu (app/styles/shelf.css).
 *
 * Pure functions only: unit-tested in shelf.test.ts, used by Bookshelf.tsx.
 */

export type SpineColour = "oxblood" | "teal" | "cream" | "night" | "reading" | "sbr";

export interface SpineSize {
  /** width, bu */
  w: number;
  /** height, bu (the compartment is 200) */
  h: number;
}

/** Chapter spines by shelf position: varied, like a real shelf (§5.10: 36–64px wide, 220–260px tall at 1440). */
const CHAPTER_SIZES: readonly SpineSize[] = [
  { w: 46, h: 178 },
  { w: 52, h: 166 },
  { w: 44, h: 184 },
  { w: 50, h: 162 },
  { w: 48, h: 174 },
  { w: 42, h: 170 },
];
/** The glowing Currently reading book. */
export const READING_SIZE: SpineSize = { w: 48, h: 172 };
/** The Steel Ball Run homage: a thin spine (§5.10: 28px at 1440). */
export const SBR_SIZE: SpineSize = { w: 22, h: 180 };

/** Size of the i-th chapter spine (0-based, left to right). */
export function spineSize(i: number): SpineSize {
  const n = CHAPTER_SIZES.length;
  return CHAPTER_SIZES[((Math.floor(i) % n) + n) % n];
}

/**
 * Roving focus along the shelf (APG toolbar): Left/Right step and wrap,
 * Home/End jump. Up/Down are left to the page (they scroll). null = not ours.
 */
export function shelfKey(key: string, at: number, n: number): number | null {
  if (n <= 0) return null;
  switch (key) {
    case "ArrowRight":
      return (at + 1) % n;
    case "ArrowLeft":
      return (at - 1 + n) % n;
    case "Home":
      return 0;
    case "End":
      return n - 1;
    default:
      return null;
  }
}

/**
 * Asks the room (RoomMotion, camera mode) to bring a scene up, settled, at
 * once: a book closed after the layout changed under it (a resize, a mode
 * change) puts the visitor back at the shelf. detail: the scene id.
 */
export const SHOW_SCENE_EVENT = "room:show-scene";

/**
 * An open book adds one history entry (same URL, this key in its state), so
 * Back closes the book instead of leaving the page, and Forward opens it again.
 */
export const BOOK_STATE_KEY = "msBook";

/** The book a history entry's state says is open, if it is one of ours. */
export function bookFromState(state: unknown, ids: readonly string[]): string | null {
  if (!state || typeof state !== "object") return null;
  const v = (state as Record<string, unknown>)[BOOK_STATE_KEY];
  return typeof v === "string" && ids.includes(v) ? v : null;
}

export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Open / close flight (camera mode). The closed book is a box whose front
 * cover lies on the open spread's right half (`cover`) and whose spine is its
 * left face. It turns about the spine's centre line: at 90° only the spine
 * faces the visitor. Returns the start keyframe that puts that spine exactly
 * on the shelf's spine button (`spine`): translate (px, moving the cover's
 * left-middle point onto the spine's centre), scale, and the box depth
 * (`thick`, px before scaling) that makes the turned spine as wide as the button.
 */
export function flightFrom(spine: Rect, cover: Rect, view?: View) {
  const scale = cover.height > 0 ? spine.height / cover.height : 1;
  const thick = scale > 0 ? spine.width / scale : spine.width;
  const cx = spine.left + spine.width / 2;
  const cy = spine.top + spine.height / 2;
  // In 3D (the stage's perspective) the turned spine lies thick/2 behind the
  // stage plane (the box turns about its centre, and scale() leaves depth alone),
  // so it is drawn k times smaller, pulled towards the perspective origin. Aim
  // for the point (and size) that this projection carries onto the spine.
  const k = view && view.perspective > 0 ? view.perspective / (view.perspective + thick / 2) : 1;
  const ox = view?.originX ?? cx;
  const oy = view?.originY ?? cy;
  return {
    x: ox + (cx - ox) / k - cover.left,
    y: oy + (cy - oy) / k - (cover.top + cover.height / 2),
    scale: scale / k,
    thick,
  };
}

/** Where the flight is seen from: the stage's perspective (px) and perspective origin (viewport px). */
export interface View {
  perspective: number;
  originX: number;
  originY: number;
}

/**
 * The stage perspective (px) for the flight: the lid turning about the spine
 * swings its free edge `lid` px towards the eye; at perspective p that edge is
 * drawn `height * p / (p - lid)` tall. Keep it inside the viewport (`room`, the
 * viewport height less a margin), or the upright lid runs off the top and the
 * bottom of the screen. Never flatter than `base` (the CSS value).
 */
export function liftPerspective(lid: number, height: number, room: number, base = 2200): number {
  if (lid <= 0 || height <= 0 || room <= height) return base;
  return Math.max(base, Math.ceil((lid * room) / (room - height)));
}

const WORDS = [
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
];

/** "Chapter one" and so on (the title page's kicker); digits past twelve. */
export function chapterWord(n: number): string {
  return WORDS[n - 1] ?? String(n);
}

/** Roman numeral for the chapter's big decorative number (1 … 3999). */
export function roman(n: number): string {
  if (!Number.isInteger(n) || n < 1 || n > 3999) return String(n);
  const table: [number, string][] = [
    [1000, "M"],
    [900, "CM"],
    [500, "D"],
    [400, "CD"],
    [100, "C"],
    [90, "XC"],
    [50, "L"],
    [40, "XL"],
    [10, "X"],
    [9, "IX"],
    [5, "V"],
    [4, "IV"],
    [1, "I"],
  ];
  let out = "";
  let v = n;
  for (const [k, s] of table) {
    while (v >= k) {
      out += s;
      v -= k;
    }
  }
  return out;
}

/** Reading progress, 0 … 1 (for the amber fill of the progress line). */
export function readingProgress(page: number, pages: number): number {
  if (!(pages > 0) || !Number.isFinite(page)) return 0;
  return Math.min(1, Math.max(0, page / pages));
}

/** One spine on the shelf, as the client component gets it. */
export interface ShelfBook {
  /** chapter slug, "reading" or "sbr"; its dialog is `book-${id}` (none for "sbr") */
  id: string;
  kind: "chapter" | "reading" | "sbr";
  /** lettering on the spine */
  spine: string;
  /** accessible name (contains the lettering, WCAG 2.5.3) */
  label: string;
  colour: SpineColour;
  /** chapter number, lettered at the foot of the spine */
  n?: number;
  size: SpineSize;
}

/** The dialog id of a book. */
export const bookDialogId = (id: string) => `book-${id}`;
