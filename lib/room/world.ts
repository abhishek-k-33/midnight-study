/**
 * The room as one camera world (DESIGN.md §4.4): 2880 × 1800 world units.
 *
 * The M1 hero frame (1440 × 900, components/room/RoomArt.tsx) sits at FRAME in
 * the world; the other scenes are drawn around it (components/room/WorldArt.tsx).
 *
 * Camera maths. 1 world unit = `u` CSS px, cover-fitting a 1440 × 900 frame
 * into the viewport (u = max(vw/1440, vh/900), the same fit as M1). A keyframe
 * says "world point (wx, wy) lands on viewport point (fx·vw + ox·u, fy·vh + oy·u)
 * at zoom s". A view is the resulting transform: screen = world · S + (tx, ty).
 *
 * Pure functions only: unit-tested in world.test.ts, used by RoomMotion.
 */

import { BOARD } from "./cork";

export const WORLD = { W: 2880, H: 1800 } as const;
/**
 * Plain wall drawn above the world's top edge (units). The cork board hangs high
 * (above the hero view), so its shot needs a little wall above it to sit centred.
 */
export const CEIL = 360;
/** Where the M1 hero frame sits in the world. */
export const FRAME = { x: 720, y: 370, w: 1440, h: 900 } as const;
/** The bookshelf on the left wall (About), world units; drawn in WorldArt. */
export const BOOKSHELF = { x: 250, y: 640, w: 420, h: 600 } as const;
/** Inside the case (between its side boards), world units. */
export const SHELF_INNER = { x: BOOKSHELF.x + 18, w: BOOKSHELF.w - 36, top: BOOKSHELF.y + 18 } as const;
/**
 * Top edges of the four shelf boards (14 units thick), world units. The top
 * compartment is the tall one (200 units): the real books (HTML) stand in it;
 * the three below hold drawn books.
 */
export const SHELF_BOARDS = [858, 975, 1092, 1210] as const;
/** Height of the top compartment, where the real books stand. */
export const SHELF_ROW_H = SHELF_BOARDS[0] - SHELF_INNER.top;
/**
 * The top shelf board (About): the HTML row of book spines stands on it. The
 * shot puts this board right under the measured row, at the row's width, so
 * one world unit = row width / 384 px (the "book unit" in shelf.css).
 */
export const SHELF_SEAT: Seat = {
  x: SHELF_INNER.x + SHELF_INNER.w / 2,
  y: SHELF_BOARDS[0],
  w: SHELF_INNER.w,
};

export interface Keyframe {
  wx: number;
  wy: number;
  fx: number;
  fy: number;
  ox?: number;
  oy?: number;
  s: number;
}

export interface View {
  tx: number;
  ty: number;
  /** px per world unit (zoom × u) */
  S: number;
}

/**
 * A scene's settled shot: a subject box framed in the free area beside the
 * scene's text panel (never under it), at zoom `s` or less if it would not fit.
 */
export interface Shot {
  /** subject in world units [x, y, w, h] */
  box: readonly [number, number, number, number];
  /** preferred zoom (× u); lowered so the box fits the free area */
  s: number;
  /** where the box sits vertically in the free area: 0 top … 1 bottom (default .5) */
  ay?: number;
  /**
   * A world surface an HTML element stands on (the board on the side table): when
   * the free area carries that element's measured spot (`Free.seat`), the shot is
   * framed so the surface lies right under it instead of using `box`.
   */
  seat?: Seat;
}

/**
 * Skills (§5.7): the cork inside its wooden frame, world units. It hangs high on
 * the back wall, above the hero view (whose top edge is world y ≈ 370), and has
 * the board's aspect (BOARD in lib/room/cork.ts): the HTML board of flashcards
 * is seated on it (CORK_SEAT), 1 cu = 560 / BOARD.w world units. Its bottom
 * edge (frame included) stays at y 360.
 */
export const CORK = {
  x: 910,
  y: 344 - Math.round((560 * BOARD.h) / BOARD.w),
  w: 560,
  h: Math.round((560 * BOARD.h) / BOARD.w),
} as const;
/** The cork frame's width around CORK, world units. */
export const CORK_FRAME = 16;
/** The HTML board's bottom edge sits on the cork's bottom edge, at the cork's width. */
export const CORK_SEAT: Seat = { x: CORK.x + CORK.w / 2, y: CORK.y + CORK.h, w: CORK.w };

/** A point + width: in world units on a Shot, in px (bottom-centre of the element) on a Free. */
export interface Seat {
  x: number;
  y: number;
  w: number;
}

/**
 * The side table's top (WorldArt SideTable): the board's bottom edge sits on the
 * middle of the top surface; `w` is how much of the top the board covers (the
 * rest shows on both sides, so it reads as standing on the table). Small enough
 * that the zoom keeps the world's right edge past the viewport at 1440px (else
 * clampView would push the board off its layout spot, into the scoresheet).
 */
export const TABLE_SEAT: Seat = { x: 2510, y: 1150, w: 330 };

/**
 * The scoresheet's world spot (camera). It lies on the side table beside the
 * board, seated on the board's own spot (RoomMotion), so it moves and scales
 * rigidly with the room. When clampView moves the world right on wide screens
 * (1920+), the board ends up `shift` px right of its layout spot while held;
 * the sheet follows only as far as the screen allows (`space` px to the right
 * edge). The rest is taken off its spot in world units (`S`: the held zoom), so
 * it stays a fixed point of the room while the camera travels.
 */
export function sheetSeat(shift: number, space: number, S: number): Seat {
  const follow = shift > 0 ? Math.min(shift, Math.max(0, space)) : shift;
  return { ...TABLE_SEAT, x: TABLE_SEAT.x + (follow - shift) / S };
}

/**
 * The monitor's screen (RoomArt Monitor: frame 834, 410, 220 × 146) in world
 * units. How I work seats its HTML screen on it: the shot puts this screen's
 * bottom edge right under the measured HTML screen, at the same width.
 */
export const MONITOR_SCREEN = { x: 1554, y: 780, w: 220, h: 146 } as const;
/** The monitor vignette (stack / reduced): bezel, stand and a little wall, world units. */
export const MON_CROP = [1510, 746, 310, 238] as const;
export const SCREEN_SEAT: Seat = {
  x: MONITOR_SCREEN.x + MONITOR_SCREEN.w / 2,
  y: MONITOR_SCREEN.y + MONITOR_SCREEN.h,
  w: MONITOR_SCREEN.w,
};

/** The part of the viewport not covered by the scene's panel, px. */
export interface Free {
  /** where the scene's HTML element stands while held (see Shot.seat), px */
  seat?: Seat;
  l: number;
  r: number;
  t: number;
  b: number;
}

export type SceneId = "top" | "statement" | "work" | "how-i-work" | "about" | "skills" | "contact";

export interface SceneDef {
  id: SceneId;
  /** Section length in viewport heights (camera mode). The text holds for (len − 1) of them. */
  len: number;
  /**
   * Hold (viewport heights) the next pan may never eat into (default 0.3). The
   * statement keeps a full viewport: it fills, then the finished sentence is held.
   */
  minHold?: number;
  /** Settled camera for the scene. */
  key: Keyframe | Shot;
  /** Which side its text panel (or the statement paper) sits on in camera mode. */
  side: "left" | "right";
  /** Stack-mode vignette crop in world units [x, y, w, h] (none for hero/statement: they have their own). */
  crop?: readonly [number, number, number, number];
}

/** Hero at rest = the M1 wide frame: world x 1368 (frame x 648) on 45% of the viewport, frame centre mid-height. */
export const HERO_REST: Keyframe = { wx: 1368, wy: 820, fx: 0.45, fy: 0.5, s: 1 };
/**
 * Hero pushed in = M1's `translateY(-3%) scale(1.22)` around (65.6%, 76%) of the frame,
 * written as a keyframe: that origin (world 1664.6, 1054) stays put, 27 units higher.
 */
export const HERO_PUSH: Keyframe = { wx: 1664.6, wy: 1054, fx: 0.45, ox: 296.6, fy: 0.5, oy: 207, s: 1.22 };

/**
 * Scenes in page order, with the subject of each shot on the world map (§4.4).
 * Deviations from the §4.4 sketch, forced by the M1 art: the monitor is at
 * world (1540–1795, 760–995), the cork board hangs above the hero copy's
 * plain wall (it must stay out of the hero view), not beside the shelf, and
 * Contact's text sits on the right (the left of that shot is the busy desk).
 * Lengths: §4.4 (1.5) plus what the pan out of a scene borrows, so the camera
 * never outruns the scroll (see buildLegs) and Projects, About and Skills still
 * rest for more than 0.6 screen (§8.3). How I work: 5.0 for its five
 * pinned steps (STEP_COUNT in steps.ts) + 1.0 for the principle cards.
 */
export const SCENES: readonly SceneDef[] = [
  { id: "top", len: 2.2, key: HERO_PUSH, side: "left" },
  // the paper sheet (HTML) on the left; Mero, awake on the keyboard, and the mug beside it
  { id: "statement", len: 2.4, minHold: 1, key: { box: [1552, 872, 290, 232], s: 1.9 }, side: "left" },
  // the chess side table, right of the desk. The real board (HTML) stands on it:
  // RoomMotion measures the board and the shot puts the tabletop under it (seat);
  // the box is the fallback before the first measure
  {
    id: "work",
    len: 2.3,
    key: { box: [2282, 1030, 760, 214], s: 1.5, ay: 0.68, seat: TABLE_SEAT },
    side: "left",
    crop: [2236, 990, 560, 300],
  },
  // close on the monitor: the HTML screen of the How I work steps is seated on
  // its drawn screen (seat, measured by RoomMotion; the box is the fallback).
  // 5 screens of pinned steps (§4.4) + 1 for the principle cards after them.
  // The pan to About never eats into the steps (minHold 4 = the 5-screen track
  // minus the screen it is seen in): it runs while the cards scroll past.
  {
    id: "how-i-work",
    len: 6,
    minHold: 4,
    key: { box: [1536, 758, 262, 240], s: 2.4, ay: 0.3, seat: SCREEN_SEAT },
    side: "left",
    crop: [1460, 730, 420, 300],
  },
  // the bookshelf on the left wall; text on the right. The real books (HTML)
  // stand on its top shelf board (seat, measured by RoomMotion; the box is the fallback)
  {
    id: "about",
    len: 2.1,
    key: { box: [BOOKSHELF.x - 22, BOOKSHELF.y - 90, BOOKSHELF.w + 44, 708], s: 1.3, seat: SHELF_SEAT },
    side: "right",
    crop: [BOOKSHELF.x - 40, 600, 500, 380],
  },
  // up to the cork board. The flashcards (HTML) are seated on the cork
  // (seat, measured by RoomMotion; the box, the framed board, is the fallback)
  {
    id: "skills",
    len: 2.4,
    key: {
      box: [CORK.x - CORK_FRAME, CORK.y - CORK_FRAME, CORK.w + 2 * CORK_FRAME, CORK.h + 2 * CORK_FRAME],
      s: 1.3,
      seat: CORK_SEAT,
    },
    side: "left",
  },
  // the desk corner under the window: the envelope on the sill, the lamp, the
  // record player. Text on the right, over plain wall. The box keeps the sill
  // ≥ 200px below the viewport top and the hero cat at the keyboard wholly out
  // of shot at every camera size, so no cat peeks in at an edge (no place-cat
  // here: cats.test.ts, "Contact shot", step 8)
  {
    id: "contact",
    len: 1.2,
    key: { box: [1960, 560, 300, 480], s: 2.2 },
    side: "right",
    crop: [1830, 600, 400, 360],
  },
];

export const sceneDef = (id: SceneId) => SCENES.find((s) => s.id === id)!;
export const isShot = (k: Keyframe | Shot): k is Shot => "box" in k;

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** ease-settle-ish (cubic out): the M1 hero push. */
export const settle = (t: number) => 1 - Math.pow(1 - t, 3);
/** Symmetric ease for pans between scenes. */
export const smooth = (t: number) => t * t * (3 - 2 * t);

/** px per world unit at zoom 1 (cover-fit of the 1440 × 900 frame). */
export function unitPx(vw: number, vh: number) {
  return Math.max(vw / FRAME.w, vh / FRAME.h);
}

/** The fixed header's height (it reappears on scroll up): panels and shots keep clear of it. */
export const HEADER_PX = 74;
/** Space between a panel and the subject it sits beside, px. */
export const GAP = 48;

/**
 * Free area beside a panel, from the CSS (room.css: panel `min(33rem, 40vw)` on
 * the page margin). RoomMotion measures the real panels; this is the fallback.
 */
export function defaultFree(
  side: "left" | "right",
  vw: number,
  vh: number,
  panelW = Math.min(528, 0.4 * vw),
): Free {
  const margin = Math.max(Math.min(36, Math.max(20, 0.025 * vw)), (vw - 1368) / 2);
  return side === "left"
    ? { l: margin + panelW, r: vw, t: HEADER_PX, b: vh }
    : { l: 0, r: vw - margin - panelW, t: HEADER_PX, b: vh };
}

/** Keep the world covering the whole viewport. */
export function clampView(v: View, vw: number, vh: number): View {
  return {
    S: v.S,
    tx: Math.min(0, Math.max(vw - WORLD.W * v.S, v.tx)),
    ty: Math.min(CEIL * v.S, Math.max(vh - WORLD.H * v.S, v.ty)),
  };
}

export function viewFor(k: Keyframe | Shot, vw: number, vh: number, free?: Free): View {
  const u = unitPx(vw, vh);
  if (isShot(k)) {
    const f = free ?? defaultFree("left", vw, vh);
    if (k.seat && f.seat) {
      const S = Math.max(f.seat.w / k.seat.w, Math.max(vw / WORLD.W, vh / (WORLD.H + CEIL)));
      return clampView({ S, tx: f.seat.x - k.seat.x * S, ty: f.seat.y - k.seat.y * S }, vw, vh);
    }
    const [x, y, w, h] = k.box;
    const availW = Math.max(1, f.r - f.l - 2 * GAP);
    const availH = Math.max(1, f.b - f.t - GAP);
    const cover = Math.max(vw / WORLD.W, vh / (WORLD.H + CEIL));
    const S = Math.max(cover, Math.min(k.s * u, availW / w, availH / h));
    const cx = (f.l + f.r) / 2;
    const cy = f.t + GAP / 2 + (availH - h * S) * (k.ay ?? 0.5) + (h * S) / 2;
    return clampView({ S, tx: cx - (x + w / 2) * S, ty: cy - (y + h / 2) * S }, vw, vh);
  }
  const S = k.s * u;
  return clampView(
    {
      S,
      tx: k.fx * vw + (k.ox ?? 0) * u - k.wx * S,
      ty: k.fy * vh + (k.oy ?? 0) * u - k.wy * S,
    },
    vw,
    vh,
  );
}

/** A scene's settled view (its shot beside its panel). */
export function sceneView(def: SceneDef, vw: number, vh: number, free?: Free): View {
  return viewFor(def.key, vw, vh, free ?? defaultFree(def.side, vw, vh));
}

/** Straight blend of the transform (what M1's CSS push did). */
export function mixLinear(a: View, b: View, t: number): View {
  return { tx: lerp(a.tx, b.tx, t), ty: lerp(a.ty, b.ty, t), S: lerp(a.S, b.S, t) };
}

const centre = (v: View, vw: number, vh: number) => ({ x: (vw / 2 - v.tx) / v.S, y: (vh / 2 - v.ty) / v.S });

/** How far apart two views look, world units (between the points under the viewport centre). */
export function viewDistance(a: View, b: View, vw: number, vh: number) {
  const ca = centre(a, vw, vh);
  const cb = centre(b, vw, vh);
  return Math.hypot(cb.x - ca.x, cb.y - ca.y);
}

/**
 * Camera move: the viewport centre travels in a straight line, zoom changes
 * geometrically. `dip` (≤ 0, in log-zoom) pulls the camera back mid-way, most
 * at t = .5: long pans show the room between the two scenes, not blank wall.
 */
export function mixCamera(a: View, b: View, t: number, vw: number, vh: number, dip = 0): View {
  const ca = centre(a, vw, vh);
  const cb = centre(b, vw, vh);
  const S = a.S * Math.pow(b.S / a.S, t) * Math.exp(dip * 4 * t * (1 - t));
  const cx = lerp(ca.x, cb.x, t);
  const cy = lerp(ca.y, cb.y, t);
  return clampView({ S, tx: vw / 2 - cx * S, ty: vh / 2 - cy * S }, vw, vh);
}

/**
 * How far to pull back on a pan: enough that, half-way, the view holds the
 * distance travelled plus half a view of context. 0 for short moves.
 */
export function arcDip(a: View, b: View, vw: number, vh: number) {
  const ca = centre(a, vw, vh);
  const cb = centre(b, vw, vh);
  const Sg = Math.sqrt(a.S * b.S);
  const want = Math.min(
    Sg,
    (0.9 * vw) / (Math.abs(cb.x - ca.x) + (0.5 * vw) / Sg),
    (0.9 * vh) / (Math.abs(cb.y - ca.y) + (0.5 * vh) / Sg),
  );
  const cover = Math.max(vw / WORLD.W, vh / (WORLD.H + CEIL)) * 1.02;
  return Math.min(0, Math.log(Math.max(want, cover) / Sg));
}

/**
 * One "screen" of scene length, px: the height of the cover-fitted 1440 × 900
 * frame, max(100svh, 62.5vw) (room.css). Pans travel in world units, which
 * scale with this, so wide screens get proportionally longer scenes and the
 * camera's speed relative to the text does not depend on the aspect ratio.
 */
export const sceneUnit = (vw: number, vh: number) => Math.max(vh, vw * 0.625);

/** Fastest the camera may move on screen at the peak of a pan, × the scroll speed. */
export const MAX_SPEED = 1.2;

/**
 * Peak on-screen speed of a smoothstep pan, px per unit of t: how far the scene
 * under the viewport centre moves on screen. Divided by the leg's length in
 * scroll px, it is the camera's speed relative to the page text.
 */
export function legPeak(a: View, b: View, dip: number, vw: number, vh: number) {
  const N = 60;
  let peak = 0;
  let prev = centre(a, vw, vh);
  for (let k = 1; k <= N; k++) {
    const v = mixCamera(a, b, smooth(k / N), vw, vh, dip);
    const c = centre(v, vw, vh);
    peak = Math.max(peak, Math.hypot(c.x - prev.x, c.y - prev.y) * v.S * N);
    prev = c;
  }
  return peak;
}

/** One piece of the camera timeline, in page scroll px. */
export interface Leg {
  y0: number;
  y1: number;
  a: View;
  b: View;
  kind: "linear" | "camera";
  ease: (t: number) => number;
  dip: number;
}

/**
 * Scroll positions where each scene starts (section offsetTop, px) → camera legs.
 * `frees[i]`: the measured free area beside scene i's panel (fallback: defaultFree).
 */
export function buildLegs(
  tops: readonly number[],
  heroLen: number,
  vw: number,
  vh: number,
  frees: readonly (Free | undefined)[] = [],
): Leg[] {
  const views = SCENES.map((s, i) => (i === 0 ? viewFor(s.key, vw, vh) : sceneView(s, vw, vh, frees[i])));
  const rest = viewFor(HERO_REST, vw, vh);
  // Hero: push-in over the first 65% of its scroll (M1), with the settle ease.
  const legs: Leg[] = [
    {
      y0: tops[0],
      y1: tops[0] + 0.65 * Math.max(1, heroLen - vh),
      a: rest,
      b: views[0],
      kind: "linear",
      ease: settle,
      dip: 0,
    },
  ];
  // Every other scene: the camera travels while its text scrolls in (the last
  // viewport before the section top), then holds while the text is held.
  // Long pans start earlier, borrowing from the previous scene's hold (down to
  // its minHold), so the camera's peak speed stays near MAX_SPEED × the scroll.
  for (let i = 1; i < SCENES.length; i++) {
    const a = views[i - 1];
    const b = views[i];
    const dip = i === 1 ? 0 : arcDip(a, b, vw, vh);
    const prev = SCENES[i - 1];
    const borrow = i === 1 ? 0 : Math.max(0, prev.len - 1 - (prev.minHold ?? 0.3)) * sceneUnit(vw, vh);
    const L = Math.min(vh + borrow, Math.max(vh, legPeak(a, b, dip, vw, vh) / MAX_SPEED));
    legs.push({ y0: tops[i] - L, y1: tops[i], a, b, kind: "camera", ease: smooth, dip });
  }
  return legs;
}

export function viewAt(y: number, legs: readonly Leg[], vw: number, vh: number): View {
  let v = legs[0].a;
  for (const leg of legs) {
    if (y <= leg.y0) break;
    const t = leg.ease(clamp01((y - leg.y0) / Math.max(1, leg.y1 - leg.y0)));
    v = leg.kind === "linear" ? mixLinear(leg.a, leg.b, t) : mixCamera(leg.a, leg.b, t, vw, vh, leg.dip);
    if (y < leg.y1) break;
  }
  return v;
}

/** Is a world point inside the viewport for this view (with a margin in px)? */
export function inView(v: View, x: number, y: number, vw: number, vh: number, margin = 0) {
  const sx = x * v.S + v.tx;
  const sy = y * v.S + v.ty;
  return sx > -margin && sx < vw + margin && sy > -margin && sy < vh + margin;
}

/** CSS transform for the world element (its box is 2880 × 1800 units of `u` px; origin top-left). */
export function toTransform(v: View, vw: number, vh: number) {
  const z = v.S / unitPx(vw, vh);
  return `translate3d(${v.tx.toFixed(2)}px, ${v.ty.toFixed(2)}px, 0) scale(${z.toFixed(5)})`;
}
