import { describe, expect, it } from "vitest";
import {
  BOARD,
  CARD,
  cardAnchor,
  cardBox,
  deckBox,
  FLAT,
  HEAD,
  HEAD_GAP,
  innerEdge,
  isShort,
  MAX_DECK,
  NOTE,
  noteFoot,
  PAD,
  ROW_GAP,
  SHORT_PAD_Y,
  SPREAD_STRIPS,
  STRIP,
  STRIP_MIN_PX,
  shortLayout,
  threadPath,
  tokenCentre,
  tokenSpan,
} from "./cork";

/* Step 10 a11y: on short camera windows the strips are spread to 24px; the
   board takes more of the window's height and its content gets a vertical
   unit k of its own (cards keep their width, so names fit as before). */

/** short boards (px tall) in camera mode: 510 is the smallest (1024 wide, or 640 tall) */
const SHORT = [510, 527, 560, 590, 630, 659, 670, 700];
/** a board H px tall at the cork's aspect: 1 cu across = W / 696 = H / 660 */
const fit = (h: number) => shortLayout(h, h / BOARD.h);

describe("isShort", () => {
  it("compares the plain board's height (min(measured, window − 170)) with 660", () => {
    expect(isShort(487, 657)).toBe(true); // 1366 × 657, plain board
    expect(isShort(527, 657)).toBe(true); // the same window, board grown: still short
    expect(isShort(730, 900)).toBe(false); // 1440 × 900
    expect(isShort(670, 800)).toBe(true); // 1440 × 800 grown (plain would be 630)
    expect(isShort(510, 1000)).toBe(true); // 1024 wide: width-limited
  });
});

describe("shortLayout (strips of max(24px, 24k), cards as wide as before)", () => {
  it("gives every strip ≥ 24px and fits the board exactly", () => {
    for (const h of SHORT) {
      const cu = h / BOARD.h;
      const { k, L } = fit(h);
      expect(k).toBeLessThanOrEqual(cu + 1e-12); // never taller for their width than before
      expect(L.strip * k).toBeGreaterThanOrEqual(STRIP_MIN_PX - 1e-9);
      expect(L.strip).toBeGreaterThanOrEqual(STRIP);
      expect((2 * L.oy + L.h) * k).toBeCloseTo(h, 6); // content + the shared spare = the board
      expect(L.oy).toBeGreaterThanOrEqual(0);
      expect(L.h).toBeCloseTo(
        2 * SHORT_PAD_Y + 2 * (HEAD + HEAD_GAP + CARD.h) + 16 + SPREAD_STRIPS * L.strip,
        9,
      );
    }
  });

  it("leaves the top cards room (≥ 87px) and the deck labels their 26px", () => {
    for (const h of SHORT) {
      const cu = h / BOARD.h;
      const { k } = fit(h);
      expect(CARD.h * k).toBeGreaterThanOrEqual(87);
      // label: top 5k, max(26px, 30cu) tall, inside its head row (48k)
      expect(5 * k + Math.max(26, 30 * cu)).toBeLessThanOrEqual((HEAD + HEAD_GAP) * k + 1e-9);
    }
    // the worked examples (cork.ts): 1366 × 657 → 527px, 1024 × 640 → 510px
    expect(CARD.h * fit(527).k).toBeCloseTo(92.7, 1);
    expect(fit(510).k).toBeCloseTo((510 - 240) / 384, 9);
  });

  it("fits two rows of full decks, top cards in line, rows apart", () => {
    for (const h of SHORT) {
      const { L } = fit(h);
      const units = 2 * L.oy + L.h;
      for (let g = 0; g < 4; g++) {
        const d = deckBox(g, MAX_DECK, L);
        expect(d.y).toBeGreaterThanOrEqual(L.oy + SHORT_PAD_Y - 1e-9);
        expect(d.y + d.h).toBeLessThanOrEqual(units - L.oy - SHORT_PAD_Y + 1e-9);
        expect(d.x).toBe(deckBox(g, MAX_DECK).x); // across: as on the plain board
        expect(d.h).toBeCloseTo(HEAD + HEAD_GAP + (MAX_DECK - 1) * L.strip + CARD.h, 9);
      }
      expect(cardBox(0, 4, L).y).toBeCloseTo(cardBox(1, 6, L).y, 9);
      expect(cardBox(2, 4, L).y).toBeCloseTo(cardBox(3, 6, L).y, 9);
      expect(deckBox(2, MAX_DECK, L).y).toBeGreaterThan(cardBox(0, MAX_DECK, L).y + CARD.h);
    }
  });

  it("keeps tokens, threads and the note on the short board", () => {
    const { L } = fit(527);
    const span = tokenSpan(L);
    expect((span.first + span.last) / 2).toBeCloseTo(L.oy + L.h / 2, 9);
    expect(span.last + 52 + NOTE.h).toBeCloseTo(noteFoot(L), 9);
    const ys = [0, 1, 2, 3].map((i) => tokenCentre(i, 4, L).y);
    expect(ys[0]).toBeGreaterThanOrEqual(span.first - 1e-9);
    expect(ys[3]).toBeLessThanOrEqual(span.last + 1e-9);
    expect(cardAnchor(3, 6, L).x).toBe(innerEdge(3));
    expect(threadPath(3, cardAnchor(3, 6, L), tokenCentre(1, 4, L))).toMatch(/^M\d/);
  });

  it("leaves the plain board as it was", () => {
    expect(FLAT).toEqual({ strip: STRIP, padY: PAD, rowGap: ROW_GAP, h: BOARD.h, oy: 0 });
    expect(tokenSpan()).toEqual(tokenSpan(FLAT));
    expect(deckBox(1, 6)).toEqual(deckBox(1, 6, FLAT));
    expect(noteFoot()).toBe(BOARD.h - PAD);
  });
});
