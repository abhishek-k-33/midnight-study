/**
 * Mero in her places (design/m9/SPEC.md, DESIGN.md §8.4): where the one cat
 * sits in each section, as pure data + the hand-off maths. Mero is she/her.
 *
 * Coordinates are world units (lib/room/world.ts). A pose is placed by its
 * *source* box (the cut-out on the pose sheet, which has a 14 px margin round
 * the drawn cat): `x` = the box's left edge, `base` = where the drawn art ends
 * at the bottom (her feet, or the cut line of a bust), `w` = the box's width.
 * The baked files (tools/bake-mero.sh) add 16 px of padding on every side;
 * `poseBox` turns a spot into the box of the baked image.
 *
 * Used by components/cat/SceneCat.tsx (layout) and RoomMotion (camera pinning
 * and the hand-off between places). Unit-tested in cats.test.ts.
 */

import {
  clamp01,
  mixCamera,
  mixLinear,
  type Leg,
  type SceneId,
  type View,
} from "./world";

/** Source size (px, before the bake padding) of every place pose. */
export const POSE_SRC = {
  sit: { w: 393, h: 468 },
  "sit-happy": { w: 407, h: 470 },
  "sit-love": { w: 407, h: 470 },
  "curious-left": { w: 425, h: 428 },
  happy: { w: 444, h: 420 },
  peek: { w: 486, h: 317 },
} as const;
export type CatPose = keyof typeof POSE_SRC;

/** Padding added round every pose by the bake (source px). */
export const BAKE_PAD = 16;
/** Cut-out margin under the drawn cat in the source files (source px). */
export const CUT = 14;

export interface PoseSpot {
  pose: CatPose;
  /** left edge of the source box, world units */
  x: number;
  /** bottom of the drawn art (feet / bust cut), world units */
  base: number;
  /** width of the source box, world units */
  w: number;
  /** hidden below the place's clip line (something stands in front of her) */
  clip?: boolean;
}

/** World box [x, y, w, h]. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type CatPlaceId = "work" | "about" | "contact";

export interface CatPlace {
  id: CatPlaceId;
  scene: SceneId;
  /** every pose layer; the first one is the idle pose */
  poses: readonly PoseSpot[];
  /** shown while she is petted (1400 ms) */
  pet: CatPose;
  /** shown while a chess piece is hovered / focused (Projects) */
  curious?: CatPose;
  /** slow blink: this pose for 300 ms every `period` s (only `sit` has a blink pair) */
  blink?: { pose: CatPose; period: number };
  /** world y of the clip line (the tabletop, the shelf crown) */
  clip?: number;
  /** the pet button's area: her visible body, world box */
  hit: Box;
  /** the "prrr" note: its right end, on its baseline, world units (above her head, lamp side;
   *  it grows leftwards so it never runs past her box) */
  prrr: { x: number; y: number };
  /**
   * The line the stack layout hangs her on (world y): the clip line where
   * something stands in front of her, else the line she sits on. SceneCat puts
   * it on the anchor element's edge (the board frame's top, the shelf crown…).
   */
  anchor: number;
  /** stack: the idle pose's width and its right inset, px, phones / ≥ 48rem */
  stack: { w: readonly [number, number]; inset: readonly [number, number] };
  /** next/image `sizes` (camera and stack sizes) */
  sizes: string;
  /**
   * Static grade (CSS filter) so she sits in her spot's light: the art is lit
   * like the hero cat under the lamp, and these places are dimmer. Not animated.
   */
  tone?: string;
}

/** k = world units per source px of a spot. */
export const spotScale = (s: PoseSpot) => s.w / POSE_SRC[s.pose].w;

/** The source box of a spot (world units). */
export function sourceBox(s: PoseSpot): Box {
  const k = spotScale(s);
  const h = POSE_SRC[s.pose].h * k;
  return { x: s.x, y: s.base + CUT * k - h, w: s.w, h };
}

/** The baked image's box (source box + the bake padding), world units. */
export function poseBox(s: PoseSpot): Box {
  const k = spotScale(s);
  const b = sourceBox(s);
  return { x: b.x - BAKE_PAD * k, y: b.y - BAKE_PAD * k, w: b.w + 2 * BAKE_PAD * k, h: b.h + 2 * BAKE_PAD * k };
}

/** A spot from its centre x (busts are placed by their centre in the spec). */
const centred = (pose: CatPose, cx: number, base: number, w: number, clip?: boolean): PoseSpot => ({
  pose,
  x: cx - w / 2,
  base,
  w,
  clip,
});

/**
 * `sit` and its blink frame `sit-happy` are drawn on the same body (the dark
 * outline starts 1 px further left on sit-happy): same scale, same top-left.
 */
function sitPair(x: number, base: number, w: number, clip?: boolean): PoseSpot[] {
  const k = w / POSE_SRC.sit.w;
  const top = base + CUT * k - POSE_SRC.sit.h * k;
  const happyBase = top + (POSE_SRC["sit-happy"].h - CUT) * k;
  return [
    { pose: "sit", x, base, w, clip },
    { pose: "sit-happy", x, base: happyBase, w: POSE_SRC["sit-happy"].w * k, clip },
  ];
}
/** sit-love = sit-happy with hearts: the same body at the same spot. */
function loveLike(pair: PoseSpot[]): PoseSpot {
  return { ...pair[1], pose: "sit-love" };
}

/* ---------- the places (design/m9/SPEC.md §2) ---------- */

/** Projects: behind the side table's right end, watching the board. */
const WORK_SIT = sitPair(2716, 1186, 100, true);
/** Contact (step 8): on the sill, left of the envelope. */
const CONTACT_SIT = sitPair(1965, 690.3, 79);

export const PLACES: Record<CatPlaceId, CatPlace> = {
  work: {
    id: "work",
    scene: "work",
    poses: [
      ...WORK_SIT,
      centred("curious-left", 2766, 1158, 102, true),
      centred("happy", 2766, 1158, 109, true),
    ],
    pet: "happy",
    curious: "curious-left",
    blink: { pose: "sit-happy", period: 7.2 },
    clip: 1136,
    hit: { x: 2723, y: 1076, w: 76, h: 60 },
    prrr: { x: 2828, y: 1064 },
    anchor: 1136,
    stack: { w: [88, 112], inset: [20, 40] },
    sizes: "(min-width: 1024px) 13vw, (min-width: 768px) 120px, 104px",
    // the side table is well right of the lamp: a little dimmer and warmer
    tone: "brightness(0.84) sepia(0.1)",
  },
  about: {
    id: "about",
    scene: "about",
    poses: [{ pose: "peek", x: 449, base: 628, w: 158 }, centred("happy", 528, 640, 113, true)],
    pet: "happy",
    clip: 627,
    hit: { x: 468, y: 545, w: 120, h: 80 },
    prrr: { x: 612, y: 545 },
    anchor: 628,
    stack: { w: [104, 120], inset: [18, 56] },
    sizes: "(min-width: 1024px) 13vw, (min-width: 768px) 120px, 104px",
    // the far wall, the dimmest spot she sits in
    tone: "brightness(0.8) sepia(0.08)",
  },
  // TODO(step 8, Contact): render <SceneCat place="contact" /> in the Contact
  // scene (stack: in its vignette, crop [1830, 600, 400, 360]; camera: pinned,
  // the shot must put the sill top ≥ 200 px below the viewport top) and add the
  // form's data-cat-mood="happy" hook (sit-love while the "sent" message shows).
  // Only place her where something real holds her (the sill): a cat in empty
  // space looks pasted on (the How I Work yarn cat and the Skills stack cat
  // were dropped for that); ground her with the sill art, a shadow if needed.
  contact: {
    id: "contact",
    scene: "contact",
    poses: [...CONTACT_SIT, loveLike(CONTACT_SIT)],
    pet: "sit-love",
    blink: { pose: "sit-happy", period: 6.6 },
    hit: { x: 1971, y: 603, w: 60, h: 86 },
    prrr: { x: 2048, y: 610 },
    anchor: 690.3,
    stack: { w: [64, 84], inset: [0, 0] },
    sizes: "(min-width: 1024px) 13vw, (min-width: 768px) 120px, 104px",
  },
};

/** The pose shown when nothing happens. */
export const idlePose = (p: CatPlace) => p.poses[0];

/** The box of the whole cat element: every pose layer (and the pet area), world units. */
export function catBox(p: CatPlace): Box {
  const boxes = [...p.poses.map(poseBox), p.hit];
  const x0 = Math.min(...boxes.map((b) => b.x));
  const y0 = Math.min(...boxes.map((b) => b.y));
  const x1 = Math.max(...boxes.map((b) => b.x + b.w));
  const y1 = Math.max(...boxes.map((b) => b.y + b.h));
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/**
 * What can be seen of her (world units): the union of the pose boxes, cut at
 * the clip line for clipped poses. The hand-off and the clearance tests use it.
 */
export function visibleBox(p: CatPlace): Box {
  const boxes = p.poses.map((s) => {
    const b = poseBox(s);
    if (!s.clip || p.clip === undefined) return b;
    return { ...b, h: Math.max(0, Math.min(b.h, p.clip - b.y)) };
  });
  const x0 = Math.min(...boxes.map((b) => b.x));
  const y0 = Math.min(...boxes.map((b) => b.y));
  const x1 = Math.max(...boxes.map((b) => b.x + b.w));
  const y1 = Math.max(...boxes.map((b) => b.y + b.h));
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/**
 * The hero cat (components/cat/Mero.tsx) awake at the keyboard: the sit pose
 * round her feet at world (1664, 1094), world units. Statement's cat, and How
 * I work's (no place-cat there: the owner dropped the yarn cat).
 */
export const HERO_CAT_BOX: Box = { x: 1560, y: 900, w: 210, h: 200 };

/* ---------- the hand-off between places (camera, SPEC §3.3) ---------- */

/** Samples per leg (as legPeak). */
const N = 60;

/** The view along a leg at progress r (0..1 of its scroll). */
export function legView(leg: Leg, r: number, vw: number, vh: number): View {
  const t = leg.ease(clamp01(r));
  return leg.kind === "linear" ? mixLinear(leg.a, leg.b, t) : mixCamera(leg.a, leg.b, t, vw, vh, leg.dip);
}

/** Is the box wholly outside the viewport (grown by `margin` px)? */
export function boxOut(b: Box, v: View, vw: number, vh: number, margin = 40) {
  const l = b.x * v.S + v.tx;
  const t = b.y * v.S + v.ty;
  const r = (b.x + b.w) * v.S + v.tx;
  const btm = (b.y + b.h) * v.S + v.ty;
  return r < -margin || l > vw + margin || btm < -margin || t > vh + margin;
}

/** Leaving: the first scroll y on the leg at which the box is out of shot (the leg's end if never). */
export function leaveAt(leg: Leg, b: Box, vw: number, vh: number) {
  for (let k = 0; k <= N; k++) if (boxOut(b, legView(leg, k / N, vw, vh), vw, vh)) return leg.y0 + ((leg.y1 - leg.y0) * k) / N;
  return leg.y1;
}

/** Arriving: the last scroll y on the leg at which the box is still out of shot (the leg's start if never). */
export function enterAt(leg: Leg, b: Box, vw: number, vh: number) {
  for (let k = N; k >= 0; k--) if (boxOut(b, legView(leg, k / N, vw, vh), vw, vh)) return leg.y0 + ((leg.y1 - leg.y0) * k) / N;
  return leg.y0;
}

/** A cat's scroll range: shown for y0 < y < y1 (page px). */
export interface CatWindow {
  key: string;
  y0: number;
  y1: number;
}

/**
 * Which cat is shown when (SPEC §3.3). `cats[i]` = the cat of scene i (a key
 * and its world box: a place's own, else the hero cat); `legs[i]` = the camera leg into scene i
 * (buildLegs). On the leg A → B, A is shown until her box is out of shot and B
 * only from the last moment hers is still out of shot, so neither pops in
 * view. If a pull-back shows both spots at once, they swap half-way (the
 * caller cross-fades). Consecutive scenes with the same cat share one window.
 */
export function catWindows(
  cats: readonly { key: string; box: Box }[],
  legs: readonly Leg[],
  vw: number,
  vh: number,
): CatWindow[] {
  const out: CatWindow[] = [];
  let i = 0;
  while (i < cats.length) {
    const c = cats[i];
    let j = i;
    while (j + 1 < cats.length && cats[j + 1].key === c.key) j++;
    const into = i > 0 ? legs[i] : undefined;
    const away = j + 1 < cats.length ? legs[j + 1] : undefined;
    let y0 = into ? enterAt(into, c.box, vw, vh) : -Infinity;
    let y1 = away ? leaveAt(away, c.box, vw, vh) : Infinity;
    // both on screen at once on the way in / out: meet half-way
    const prev = i > 0 ? cats[i - 1] : undefined;
    if (into && prev) {
      const a = leaveAt(into, prev.box, vw, vh);
      if (a > y0) y0 = (a + y0) / 2;
    }
    const next = j + 1 < cats.length ? cats[j + 1] : undefined;
    if (away && next) {
      const b = enterAt(away, next.box, vw, vh);
      if (y1 > b) y1 = (y1 + b) / 2;
    }
    out.push({ key: c.key, y0, y1 });
    i = j + 1;
  }
  return out;
}

/** Is the cat `key` shown at scroll y? */
export const catShown = (windows: readonly CatWindow[], key: string, y: number) =>
  windows.some((w) => w.key === key && y > w.y0 && y < w.y1);

