/**
 * Skills (DESIGN.md §5.7): the flashcards on the cork board. Pure functions
 * only (unit-tested in cork.test.ts); used by SkillsScene (server) and
 * Flashcards (client).
 *
 * Camera layout, in cork units (cu, 1 cu = --cu px, set by the board's CSS
 * width; lines up with the drawn cork in WorldArt, CORK in world.ts):
 *
 *   ┌─────────────────────────── BOARD.w ───────────────────────────┐
 *   │ [Languages]                            [Frontend & design]    │
 *   │ ▭ strip TypeScript                     ▭ strip Next.js        │
 *   │ ▭ strip Python          ( ♕ )          ▭ strip CSS            │
 *   │ ▭ strip SQL           Visual CI        ▭ …                    │
 *   │ ┌top card──────────┐                   ┌top card──────────┐   │
 *   │ │ JavaScript    N  │╲   ( ♘ )          │ React        C1  │   │
 *   │ └──────────────────┘ thread …          └──────────────────┘   │
 *   │ … the second row of decks the same, tokens down to here …     │
 *   │                     levels pencilled in                       │
 *   └───────────────────────────────────────────────────────────────┘
 *
 * Shingled decks, like an index-card file: one per group (2 × 2); the top card
 * whole at the front, every other card shows a strip (its name and badge)
 * above it, so all the skill names are on the board at once. The strips stay
 * in group order; the card brought to the top leaves its strip and the rest
 * close up. Project tokens down the middle column, centred on the board's
 * middle (the gap between the two rows of decks), a pencilled note at its
 * foot. Everything is placed from these
 * numbers, so the threads are plain maths: no layout reads.
 */

import type { PieceType } from "@/lib/chess";
import type { Skill } from "@/lib/content/schemas";
import { LEVEL_WORDS, LEVELS, type Level } from "@/lib/content/levels";

/** Board padding, cu. */
export const PAD = 24;
/** A flashcard (camera), cu. */
export const CARD = { w: 248, h: 124 } as const;
/** The strip of a card shown above the top card (name + badge), cu. */
export const STRIP = 24;
/** Most cards in one deck the board has room for (a group with more needs a taller board). */
export const MAX_DECK = 6;
/** The deck's label row and the gap under it, cu. */
export const HEAD = 40;
export const HEAD_GAP = 8;
/** A deck's height with `n` cards: label + strips + the top card, cu. */
export const deckHeight = (n: number, strip: number = STRIP) =>
  HEAD + HEAD_GAP + CARD.h + Math.max(0, n - 1) * strip;
/** The tallest deck (MAX_DECK cards), cu. */
export const DECK = { w: CARD.w, h: deckHeight(MAX_DECK) } as const;
/** The middle column (tokens, pencil note) and the gap between the two rows of decks, cu. */
export const MID = 152;
export const ROW_GAP = 28;
/** The board (= the drawn cork, inside its frame), cu. */
export const BOARD = { w: 2 * PAD + 2 * DECK.w + MID, h: 2 * PAD + 2 * DECK.h + ROW_GAP } as const;
/** The pencilled "levels to confirm" note at the foot of the middle column, cu. */
export const NOTE = { h: 44, y: BOARD.h - PAD - 44 } as const;
/**
 * Project token: circle radius; the span of token centres (y) and the most
 * space between two, cu. The span ends 52 cu above the pencil note (room for
 * the last token's label) and is mirrored about the board's middle, so the
 * tokens sit centred between the two rows of decks.
 */
export const TOKEN_R = 20;
const TOKEN_LAST = NOTE.y - 52;
export const TOKEN_Y = { first: BOARD.h - TOKEN_LAST, last: TOKEN_LAST, step: 100 } as const;

/* ------------------------------------------------- spread (short windows) */

/**
 * The smallest strip pitch, px: each strip is a button, and WCAG 2.5.8 wants a
 * 24px target. At 1 cu ≥ 1px the 24 cu strip already is. On short camera
 * windows (the plain board would be under 660px tall) the board is "short":
 *
 *  - the board element may use more of the window's height (skills.css
 *    `.cork[data-short]`: 40px of margin instead of 96px), and
 *  - its content is scaled on two axes: across, 1 cu = the board's width / 696
 *    as always (cards as wide as before, so names fit as before); down, 1 unit =
 *    `k` px, small enough that 10 strips of max(24px, 24k) plus the rest fit
 *    (shortLayout). The pads and the gap between the rows are tighter.
 */
export const STRIP_MIN_PX = 24;
/** Strips stacked in the board's height: two rows of full decks. */
export const SPREAD_STRIPS = 2 * (MAX_DECK - 1);
/** Short board: the top/bottom pad and the gap between the rows, vertical units. */
export const SHORT_PAD_Y = 12;
export const SHORT_ROW_GAP = 16;
/** The window space the plain board leaves around it (header 74 + 96), px. */
export const PLAIN_MARGIN_Y = 170;

/**
 * The board's content, vertically (the across axis never changes): the strip
 * pitch, the top/bottom pad and row gap, the content's height and its offset
 * from the board's top, all in vertical units (k px each). FLAT = the plain
 * board (k = 1 cu).
 */
export interface CorkLayout {
  strip: number;
  padY: number;
  rowGap: number;
  h: number;
  oy: number;
}
export const FLAT: CorkLayout = { strip: STRIP, padY: PAD, rowGap: ROW_GAP, h: BOARD.h, oy: 0 };

/**
 * Is the board short? The plain board's height is min(window height − 170,
 * width terms); a short board's is min(window height − 130, the same width
 * terms), so the plain height is min(the measured height, window height − 170)
 * either way: the answer does not flip when the board grows.
 */
export function isShort(boardPx: number, windowPx: number): boolean {
  return Math.min(boardPx, windowPx - PLAIN_MARGIN_Y) < BOARD.h;
}

/** The fixed (non-strip) content height of a short board, vertical units: 24 + 2·172 + 16 = 384. */
const SHORT_FIXED = 2 * SHORT_PAD_Y + 2 * (HEAD + HEAD_GAP + CARD.h) + SHORT_ROW_GAP;

/**
 * A short board `boardPx` tall and `cu` px per cu across: its vertical unit k
 * and layout. The content is
 *
 *   height = 384 k + 10 · max(24px, 24 k)
 *
 * so the largest k that fits is min(H / 624, (H − 240) / 384), and never more
 * than cu (cards no taller for their width than on the plain board); what is
 * left over is shared above and below (oy). E.g. 1366 × 657: H 527, cu 0.80,
 * k 0.75, cards 93px tall (plain 0.74 → 91px); 1024 × 640: H 510, k 0.70, 87px.
 */
export function shortLayout(boardPx: number, cu: number): { k: number; L: CorkLayout } {
  const k = Math.min(
    cu,
    boardPx / (SHORT_FIXED + SPREAD_STRIPS * STRIP),
    (boardPx - SPREAD_STRIPS * STRIP_MIN_PX) / SHORT_FIXED,
  );
  const strip = Math.max(STRIP, STRIP_MIN_PX / k);
  const h = SHORT_FIXED + SPREAD_STRIPS * strip;
  const oy = Math.max(0, (boardPx / k - h) / 2);
  return { k, L: { strip, padY: SHORT_PAD_Y, rowGap: SHORT_ROW_GAP, h, oy } };
}

/** The tallest deck at layout `L`, vertical units. */
const deckMax = (L: CorkLayout) => deckHeight(MAX_DECK, L.strip);

export interface Point {
  x: number;
  y: number;
}
export interface Rect extends Point {
  w: number;
  h: number;
}

/** Deck `g` (0–3): left column for even g, top row for g < 2. */
export const deckCol = (g: number) => g % 2;
export const deckRow = (g: number) => Math.floor(g / 2);

/**
 * Deck `g` of `n` cards on the board, cu. Decks in a row stand on the same
 * line (their top cards line up); a shorter deck's label sits lower.
 */
export function deckBox(g: number, n: number, L: CorkLayout = FLAT): Rect {
  const h = deckHeight(n, L.strip);
  const max = deckMax(L);
  return {
    x: PAD + deckCol(g) * (DECK.w + MID),
    y: L.oy + L.padY + deckRow(g) * (max + L.rowGap) + (max - h),
    w: DECK.w,
    h,
  };
}

/** The top card of deck `g` (`n` cards), cu: at the foot of the deck. */
export function cardBox(g: number, n: number, L: CorkLayout = FLAT): Rect {
  const d = deckBox(g, n, L);
  return { x: d.x, y: d.y + d.h - CARD.h, w: CARD.w, h: CARD.h };
}

/** The inner edge of deck `g` (the side facing the middle column), cu. */
export const innerEdge = (g: number) => (deckCol(g) === 0 ? PAD + DECK.w : BOARD.w - PAD - DECK.w);

/** Where a thread leaves the top card: its edge facing the middle column, a little above centre. */
export function cardAnchor(g: number, n: number, L: CorkLayout = FLAT): Point {
  const c = cardBox(g, n, L);
  return { x: innerEdge(g), y: c.y + c.h * 0.42 };
}

/** Where the pencilled note stands (its bottom edge), vertical units. */
export const noteFoot = (L: CorkLayout = FLAT) => L.oy + L.h - L.padY;

/**
 * The token span at layout `L` (TOKEN_Y on the plain board): the same rule,
 * up from the note, mirrored about the content's middle (between the rows).
 */
export function tokenSpan(L: CorkLayout = FLAT): { first: number; last: number; step: number } {
  if (L === FLAT) return TOKEN_Y;
  const last = noteFoot(L) - NOTE.h - 52;
  return { first: 2 * L.oy + L.h - last, last, step: TOKEN_Y.step };
}

/** Centre of project token `i` of `n`, cu (spread down the middle column). */
export function tokenCentre(i: number, n: number, L: CorkLayout = FLAT): Point {
  const x = BOARD.w / 2;
  const span = tokenSpan(L);
  if (n <= 1) return { x, y: (span.first + span.last) / 2 };
  const step = Math.min(span.step, (span.last - span.first) / (n - 1));
  // centred in the span when the tokens do not need all of it
  const top = (span.first + span.last) / 2 - (step * (n - 1)) / 2;
  return { x, y: top + i * step };
}

/**
 * A thread from deck `g`'s card to a token (string on a pin board): it runs
 * down (or up) the gap beside the deck, then bows into the token's side that
 * faces the deck, ending at its rim. It never passes over another token: it
 * stays in the gap until the token's own height.
 */
export function threadPath(g: number, from: Point, to: Point, r = TOKEN_R): string {
  const side = deckCol(g) === 0 ? -1 : 1;
  const end = { x: to.x + side * r, y: to.y };
  const c = { x: innerEdge(g) - side * 12, y: to.y };
  const f = (n: number) => Number(n.toFixed(1));
  return `M${f(from.x)} ${f(from.y)}Q${f(c.x)} ${f(c.y)} ${f(end.x)} ${f(end.y)}`;
}

/* ---------------------------------------------------------------- decks */

/**
 * Where card `i` sits in a deck of `n` whose top card is `top`: its slot from
 * the back (0 = the highest strip; n − 1 = the top card, at the front). The
 * strips keep group order.
 */
export function slotOf(i: number, top: number, n: number): number {
  if (i === top) return n - 1;
  return i < top ? i : i - 1;
}

/** The cards in the order they show, back to front (strips top-down, then the top card). */
export function visualOrder(top: number, n: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) if (i !== top) out.push(i);
  if (n > 0) out.push(top);
  return out;
}

/**
 * The deck's toolbar keys (camera): Up/Left and Down/Right move one card along
 * the deck as it shows (wrapping), Home/End go to the first/last. Returns the
 * position in visualOrder to focus, or null for a key that is not ours.
 */
export function deckKey(key: string, at: number, n: number): number | null {
  if (n <= 0) return null;
  switch (key) {
    case "ArrowDown":
    case "ArrowRight":
      return (at + 1) % n;
    case "ArrowUp":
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

/* ---------------------------------------------------------------- cards */

/** Squares filled on the six-step level bar (A1 … C2); Native fills all six. */
export function levelSteps(level: Level): number {
  return level === "Native" ? 6 : LEVELS.indexOf(level) + 1;
}

/** The level badge: "C1"; Native is "N" (as on /quick). */
export const levelBadge = (level: Level) => (level === "Native" ? "N" : level);

/** "Fluent C1"; Native is just "Native". */
const levelText = (level: Level) =>
  level === "Native" ? LEVEL_WORDS[level] : `${LEVEL_WORDS[level]} ${level}`;

/** The card button's name (§5.7): "React, Fluent C1. Show projects". */
export function cardLabel(name: string, level: Level): string {
  return `${name}, ${levelText(level)}. Show projects`;
}

/** A strip's button (camera, a card under the top one): "Python, Upper intermediate B2. Bring to top". */
export function stripLabel(name: string, level: Level): string {
  return `${name}, ${levelText(level)}. Bring to top`;
}

/** A project as a card's "proof" and as a token on the board. */
export interface ProofProject {
  slug: string;
  title: string;
  piece: PieceType;
  /** has a case study (/work/slug); otherwise "coming soon", plain text */
  caseStudy: boolean;
  /** one small line under the name: "Queen · 1–0 shipped" */
  meta: string;
}

export interface CardData {
  /** stable id: the React key, the key in the flipped/tops state and the saved return (Q4); not used in the DOM */
  id: string;
  name: string;
  level: Level;
  /** level still to confirm (placeholder) */
  unsure: boolean;
  proof: ProofProject[];
}

export interface DeckData {
  group: string;
  id: string;
  cards: CardData[];
}

/** "Frontend & design" → "frontend-design" (ids). */
export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/**
 * The decks, one per group in `groups` order (empty groups left out), each card
 * with its proof from `proofOf` (projects whose stack names the skill).
 */
export function buildDecks(
  skills: readonly Skill[],
  groups: readonly string[],
  proofOf: (s: Skill) => ProofProject[],
): DeckData[] {
  const used = new Set<string>();
  return groups
    .map((group) => ({
      group,
      id: slugify(group),
      cards: skills
        .filter((s) => s.group === group)
        .map((s) => {
          let id = slugify(s.name) || "skill";
          while (used.has(id)) id += "-x";
          used.add(id);
          return { id, name: s.name, level: s.level, unsure: s.placeholder, proof: proofOf(s) };
        }),
    }))
    .filter((d) => d.cards.length > 0);
}

/**
 * Entering camera mode (decks show one card each): which card each deck should
 * show on top. A deck keeps its top card unless one of its cards is turned over
 * (the most recently turned wins) or holds keyboard focus (wins over all), so a
 * card that was in use in the grid is still the one in view.
 */
export function topsForCamera(
  decks: readonly DeckData[],
  tops: Readonly<Record<string, number>>,
  flippedOrder: readonly string[],
  focusedCard: string | null,
): Record<string, number> {
  const next: Record<string, number> = {};
  for (const d of decks) {
    let top = tops[d.id] ?? 0;
    for (const id of flippedOrder) {
      const i = d.cards.findIndex((c) => c.id === id);
      if (i >= 0) top = i;
    }
    const f = focusedCard ? d.cards.findIndex((c) => c.id === focusedCard) : -1;
    if (f >= 0) top = f;
    next[d.id] = Math.min(top, d.cards.length - 1);
  }
  return next;
}
