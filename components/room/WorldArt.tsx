import type { CSSProperties } from "react";
import { partsIn } from "@/lib/room/parts";
import { rng, wellipse, wob, wrect } from "@/lib/room/wobble";
import { BOOKSHELF, CEIL, CORK, CORK_FRAME, FRAME, SHELF_BOARDS, SHELF_INNER, WORLD } from "@/lib/room/world";
import { C, RoomDefs } from "./RoomArt";

/**
 * The rest of the room around the M1 hero frame (DESIGN.md §4.4, §6.2): the
 * 2880 × 1800 world wall and floor, and the placeholder scenes for About
 * (bookshelf), Skills (cork board), Projects (chess side table) and Contact
 * (envelope on the window sill). Same style rules as RoomArt (§6.1).
 *
 * Everything is drawn ONCE. What every layout shows (the wall, the hero frame,
 * the envelope) and all gradients are in <WorldDefs/>, a 0 × 0 sprite that is
 * never display:none: Firefox drops gradients defined in hidden SVG. The pieces
 * only the camera visits (bookshelf, floor, cork, side table) are defined inside
 * <WorldBackdrop/>, which is display:none in stack / reduced: phones still get
 * the markup (the server cannot know the layout) but never style or lay it out.
 * Views show the art with <use>: the backdrop and every stack vignette
 * (<Vignette/>). Decorative: all aria-hidden.
 *
 * Lighting (§6.1): the desk lamp is at world ≈ (1870, 860). Every object gets an
 * amber-500 rim on the edges facing it and a hard night-950 shadow cast away from it.
 */

const ink = { stroke: C.ink, strokeLinejoin: "round", strokeLinecap: "round" } as const;
const cork = { base: "#8A6A48", shade: "#6E5238", lit: "#A88660" } as const;

export function WorldDefs() {
  return (
    <svg className="world-defs" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <RoomDefs />

        <linearGradient
          id="rw-wall"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1={FRAME.y}
          x2="0"
          y2={FRAME.y + FRAME.h}
        >
          <stop offset="0" stopColor={C.n800} />
          <stop offset="1" stopColor={C.n900} />
        </linearGradient>
        {/* same stripes as the frame, phase-aligned to it */}
        <pattern
          id="rw-stripes"
          x={FRAME.x}
          y={-CEIL}
          width="44"
          height={WORLD.H + CEIL}
          patternUnits="userSpaceOnUse"
        >
          <rect x="0" width="1.5" height={WORLD.H + CEIL} fill={C.cream100} fillOpacity=".06" />
          <rect x="5" width="1" height={WORLD.H + CEIL} fill={C.cream100} fillOpacity=".04" />
        </pattern>
        {/* far walls sink a little into night (the lamp is in the middle of the room) */}
        <linearGradient id="rw-far" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={C.n950} stopOpacity=".5" />
          <stop offset=".24" stopColor={C.n950} stopOpacity="0" />
          <stop offset=".8" stopColor={C.n950} stopOpacity="0" />
          <stop offset="1" stopColor={C.n950} stopOpacity=".45" />
        </linearGradient>
        {/* soft pool of light so the far scenes read (a reading lamp off-frame, §6.2 "lit" tone) */}
        <radialGradient id="rw-pool" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={C.wallLit} stopOpacity=".9" />
          <stop offset="1" stopColor={C.wallLit} stopOpacity="0" />
        </radialGradient>

        <radialGradient id="rw-cork-lit" cx="0.78" cy="0.92" r="0.9">
          <stop offset="0" stopColor={C.a400} stopOpacity=".16" />
          <stop offset=".6" stopColor={C.a400} stopOpacity=".04" />
          <stop offset="1" stopColor={C.n950} stopOpacity=".18" />
        </radialGradient>

        <g id="rw-bg">
          <rect y={-CEIL} width={WORLD.W} height={WORLD.H + CEIL} fill="url(#rw-wall)" />
          <rect y={-CEIL} width={WORLD.W} height={WORLD.H + CEIL} fill="url(#rw-stripes)" />
          <ellipse
            cx={BOOKSHELF.x + BOOKSHELF.w / 2}
            cy="900"
            rx="420"
            ry="420"
            fill="url(#rw-pool)"
            opacity=".6"
          />
          <ellipse cx="1190" cy="150" rx="460" ry="340" fill="url(#rw-pool)" opacity=".55" />
          <ellipse cx="2510" cy="1080" rx="420" ry="300" fill="url(#rw-pool)" opacity=".6" />
          <rect y={-CEIL} width={WORLD.W} height={WORLD.H + CEIL} fill="url(#rw-far)" />
          {/* floor + skirting all round (the desk covers its middle); the floor is a
              shade above night-950 so the hard night-950 shadows read on it */}
          <rect y="1238" width={WORLD.W} height={WORLD.H - 1238} fill={C.n900} />
          <path
            d={wob(
              [
                [0, 1226],
                [WORLD.W, 1227],
                [WORLD.W, 1240],
                [0, 1239],
              ],
              1101,
            )}
            fill={C.w800}
            {...ink}
            strokeWidth={2}
          />
          <g stroke={C.n800} strokeWidth={1.5} strokeLinecap="round" opacity=".7">
            <path d="M0 1300H2880M0 1380H2880M0 1490H2880" />
          </g>
        </g>

        <Envelope />
      </defs>
    </svg>
  );
}

/** Camera mode: the whole world, the hero frame included (its own svg is hidden there). */
export function WorldBackdrop() {
  return (
    <svg
      className="room__backdrop"
      viewBox={`0 0 ${WORLD.W} ${WORLD.H}`}
      aria-hidden="true"
      focusable="false"
    >
      {/* camera-only art: here, not in WorldDefs, so stack mode skips it (see the top) */}
      <defs>
        <Bookshelf />
        <FloorBits />
        <CorkBoard />
        <SideTable />
      </defs>
      <use href="#rw-bg" />
      <use href="#sc-shelf" />
      <use href="#sc-floor" />
      <use href="#sc-cork" />
      <use href="#sc-table" />
      <use href="#rm-frame" x={FRAME.x} y={FRAME.y} />
      <use href="#sc-envelope" />
    </svg>
  );
}

/**
 * Stack mode: a cropped window onto the same world (fixed aspect ratio: no layout
 * shift, also while room.css skips its content off screen). Only the pieces the
 * crop reaches are drawn.
 */
export function Vignette({
  crop,
  className = "",
}: {
  crop: readonly [number, number, number, number];
  className?: string;
}) {
  const [x, y, w, h] = crop;
  return (
    <div
      className={`vignette ${className}`}
      style={{ aspectRatio: `${w} / ${h}`, "--ar": w / h } as CSSProperties}
      aria-hidden="true"
    >
      <svg viewBox={`${x} ${y} ${w} ${h}`} preserveAspectRatio="xMidYMid slice" focusable="false">
        <use href="#rw-bg" />
        <use href="#rm-frame" x={FRAME.x} y={FRAME.y} />
        {partsIn(crop).map((id) => (
          <use key={id} href={`#${id}`} />
        ))}
      </svg>
    </div>
  );
}

/* ------------------------------------------------------------------------ */

const BOOK_FILLS = [C.teal, C.oxblood, C.sbr, C.cream200, C.n700, C.w500, C.oxblood, C.teal];

/**
 * About (§5.10, §6.3): a tall bookshelf on the left wall. The top compartment
 * is left empty: the real books (HTML spines, components/room/Bookshelf.tsx)
 * stand on its board (SHELF_SEAT). The three rows below hold drawn books.
 */
function Bookshelf() {
  const { x, y, w, h } = BOOKSHELF;
  const shelves = SHELF_BOARDS;
  const rand = rng(4242);
  const books: string[] = [];
  const rims: string[] = [];
  const fills: { d: string; fill: string }[] = [];
  shelves.forEach((base, si) => {
    // the top row is the real one (HTML)
    if (si === 0) return;
    const room = base - (shelves[si - 1] + 14);
    let bx = x + 26 + Math.floor(rand() * 10);
    while (bx < x + w - 50) {
      const bw = 14 + Math.floor(rand() * 13);
      const bh = Math.round(room * (0.62 + rand() * 0.3));
      const lean = rand() < 0.12 ? 12 : 0;
      const d = wrect(bx, base - bh, bw, bh, 2, 2000 + si * 50 + books.length, { amp: 0.4 });
      const fill = BOOK_FILLS[Math.floor(rand() * BOOK_FILLS.length)];
      fills.push({ d, fill });
      books.push(lean ? `rotate(${lean} ${bx} ${base})` : "");
      rims.push(`M${bx + 3} ${base - bh + 10}h${bw - 6}M${bx + 3} ${base - 12}h${bw - 6}`);
      bx += bw + 2 + (lean ? 8 : 0);
      if (rand() < 0.08) bx += 30; // a gap on the shelf
    }
  });
  return (
    <g id="sc-shelf">
      {/* cast shadows, away from the lamp (left): on the wall, and a hard one on the floor */}
      <path d={wrect(x - 16, y + 10, w, h, 6, 1990)} fill={C.n950} opacity=".45" />
      <path
        d={wob(
          [
            [x - 4, y + h - 2],
            [x + w, y + h - 2],
            [x + w - 70, y + h + 30],
            [x - 120, y + h + 30],
          ],
          1989,
        )}
        fill={C.n950}
        opacity=".45"
      />
      <path d={wrect(x, y, w, h, 6, 1991)} fill={C.w700} {...ink} strokeWidth={3} />
      <path d={wrect(x + 18, y + 18, w - 36, h - 30, 3, 1992)} fill={C.w800} {...ink} strokeWidth={2} />
      {/* the top compartment catches a little lamp light (the real books stand there) */}
      <path
        d={wrect(
          SHELF_INNER.x + 2,
          SHELF_INNER.top + 2,
          SHELF_INNER.w - 4,
          shelves[0] - SHELF_INNER.top - 2,
          3,
          1994,
        )}
        fill="url(#rw-pool)"
        opacity=".35"
      />
      {fills.map((b, i) => (
        <g key={i} transform={books[i] || undefined}>
          <path d={b.d} fill={b.fill} {...ink} strokeWidth={2} />
          <path d={rims[i]} stroke={C.a600} strokeOpacity=".6" strokeWidth={2} />
        </g>
      ))}
      {shelves.map((base, i) => (
        <g key={base}>
          <path d={wrect(x + 12, base, w - 24, 14, 2, 1993 + i)} fill={C.w500} {...ink} strokeWidth={2} />
          <path
            d={wob(
              [
                [x + 18, base + 14],
                [x + w - 18, base + 14],
                [x + w - 18, base + 22],
                [x + 18, base + 22],
              ],
              1997 + i,
            )}
            fill={C.n950}
            opacity=".3"
          />
        </g>
      ))}
      {/* crown + plinth */}
      <path d={wrect(x - 10, y - 14, w + 20, 18, 3, 2001)} fill={C.w500} {...ink} strokeWidth={3} />
      {/* rim light on the lamp side (right): the case edge and the crown */}
      <path
        d={wob(
          [
            [x + w + 2, y + 6],
            [x + w + 2, y + h - 6],
          ],
          2002,
          { closed: false },
        )}
        stroke={C.a500}
        strokeOpacity=".8"
        strokeWidth={2.5}
        fill="none"
      />
      <path d={`M${x + w / 2} ${y - 15}H${x + w + 8}`} stroke={C.a500} strokeOpacity=".7" strokeWidth={2} />
      <Plant x={x + 70} y={y - 14} />
      {/* hatching on the shaded side */}
      <g stroke={C.ink400} strokeOpacity=".5" strokeWidth={1.5} strokeLinecap="round">
        <path d={`M${x + 6} ${y + 120}l-4 12M${x + 6} ${y + 300}l-4 12M${x + 6} ${y + 480}l-4 12`} />
      </g>
    </g>
  );
}

/** A small potted plant on the bookshelf crown: something to see on the pans across the left wall. */
function Plant({ x, y }: { x: number; y: number }) {
  const leaves: [number, number, number, number][] = [
    // [tip dx, tip dy, width, seed]
    [-36, -52, 11, 2101],
    [-10, -70, 10, 2102],
    [18, -62, 10, 2103],
    [40, -38, 9, 2104],
    [-24, -30, 9, 2105],
  ];
  return (
    <g>
      <path
        d={wob(
          [
            [x - 30, y + 2],
            [x + 50, y + 2],
            [x + 30, y + 14],
            [x - 50, y + 14],
          ],
          2099,
        )}
        fill={C.n950}
        opacity=".45"
        transform="translate(-14 0)"
      />
      {leaves.map(([dx, dy, lw, seed]) => {
        const bx = x;
        const by = y - 32;
        const mx = bx + dx / 2;
        const my = by + dy / 2;
        const nx = (-dy / Math.hypot(dx, dy)) * lw;
        const ny = (dx / Math.hypot(dx, dy)) * lw;
        return (
          <g key={seed}>
            <path
              d={`M${bx} ${by}Q${mx + nx} ${my + ny} ${bx + dx} ${by + dy}Q${mx - nx} ${my - ny} ${bx} ${by}Z`}
              fill={C.teal}
              {...ink}
              strokeWidth={2}
            />
            <path
              d={`M${bx} ${by}L${bx + dx * 0.8} ${by + dy * 0.8}`}
              stroke={C.n950}
              strokeOpacity=".5"
              strokeWidth={1.2}
            />
          </g>
        );
      })}
      <path
        d={wob(
          [
            [x - 22, y - 34],
            [x + 22, y - 34],
            [x + 17, y],
            [x - 17, y],
          ],
          2100,
        )}
        fill={C.a600}
        {...ink}
        strokeWidth={2.5}
      />
      <path d={`M${x - 22} ${y - 34}h44`} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
      <path
        d={`M${x + 19} ${y - 28}L${x + 14} ${y - 4}`}
        stroke={C.a300}
        strokeOpacity=".8"
        strokeWidth={2}
        strokeLinecap="round"
      />
    </g>
  );
}

/**
 * Low on the left wall, between the bookshelf and the desk (on the pans across
 * the room; under the hero copy, below its button): Mero's empty bed and a
 * stack of books on the floor.
 */
function FloorBits() {
  const books: [number, number, number, string][] = [
    // [x, width, height, fill] bottom-up
    [1266, 92, 16, C.oxblood],
    [1272, 80, 14, C.teal],
    [1262, 86, 15, C.sbr],
  ];
  let by = 1240;
  return (
    <g id="sc-floor">
      {/* hard shadows away from the lamp (left) */}
      <path
        d={wob(
          [
            [960, 1238],
            [1150, 1238],
            [1110, 1262],
            [900, 1262],
          ],
          6001,
        )}
        fill={C.n950}
        opacity=".45"
      />
      <path
        d={wob(
          [
            [1256, 1238],
            [1356, 1238],
            [1330, 1256],
            [1222, 1256],
          ],
          6002,
        )}
        fill={C.n950}
        opacity=".45"
      />
      {/* the bed: a round cushion, seen from the side */}
      <path d={wellipse(1060, 1214, 96, 28, 6003, 0.6)} fill={C.oxblood} {...ink} strokeWidth={3} />
      <path d={wellipse(1060, 1204, 70, 14, 6004, 0.4)} fill={C.w800} {...ink} strokeWidth={2} />
      <path d={wellipse(1060, 1210, 62, 9, 6005, 0.3)} fill={C.cream200} opacity=".55" />
      <path
        d="M1150 1204Q1158 1218 1146 1232"
        stroke={C.a500}
        strokeOpacity=".7"
        strokeWidth={2}
        fill="none"
        strokeLinecap="round"
      />
      {/* a few tufts of black fur: she was here */}
      <path d="M1040 1206l6 -4M1072 1208l5 -5" stroke={C.ink} strokeWidth={1.5} strokeLinecap="round" />
      {books.map(([x, w, h, fill], i) => {
        by -= h;
        return (
          <g key={i}>
            <path d={wrect(x, by, w, h, 2, 6010 + i, { amp: 0.4 })} fill={fill} {...ink} strokeWidth={2} />
            <path
              d={`M${x + w - 2} ${by + 3}v${h - 6}`}
              stroke={C.a500}
              strokeOpacity=".7"
              strokeWidth={1.5}
            />
            <path
              d={`M${x + 8} ${by + h / 2}h${w - 24}`}
              stroke={C.a600}
              strokeOpacity=".5"
              strokeWidth={1.2}
            />
          </g>
        );
      })}
    </g>
  );
}

/**
 * Skills (§5.7, §6.3): the cork board, bare. The flashcards, the project tokens,
 * the threads and the pencil note are HTML (components/room/Flashcards.tsx),
 * seated on the cork in camera mode (CORK_SEAT in lib/room/world.ts). Here:
 * the wooden frame, the cork with its specks, old pin holes, the lamp rim.
 */
function CorkBoard() {
  const { x, y, w, h } = CORK;
  const F = CORK_FRAME;
  const rand = rng(777);
  const specks = Array.from(
    { length: 150 },
    () => [x + 4 + rand() * (w - 8), y + 4 + rand() * (h - 8)] as const,
  );
  const holes = Array.from(
    { length: 14 },
    () => [x + 20 + rand() * (w - 40), y + 20 + rand() * (h - 40)] as const,
  );
  return (
    <g id="sc-cork">
      {/* hard cast shadow, away from the lamp (down-left) */}
      <path d={wrect(x - F - 16, y - F + 12, w + 2 * F, h + 2 * F, 6, 3001)} fill={C.n950} opacity=".45" />
      <path d={wrect(x - F, y - F, w + 2 * F, h + 2 * F, 6, 3002)} fill={C.w500} {...ink} strokeWidth={3} />
      {/* mitred corners of the frame */}
      <path
        d={`M${x - F + 3} ${y - F + 3}L${x + 1} ${y + 1}M${x + w + F - 3} ${y - F + 3}L${x + w - 1} ${y + 1}M${x - F + 3} ${y + h + F - 3}L${x + 1} ${y + h - 1}M${x + w + F - 3} ${y + h + F - 3}L${x + w - 1} ${y + h - 1}`}
        stroke={C.ink}
        strokeOpacity=".55"
        strokeWidth={1.5}
      />
      <path d={wrect(x, y, w, h, 2, 3003)} fill={cork.base} {...ink} strokeWidth={2} />
      {/* the lamp's light falls from the lower right */}
      <path d={wrect(x + 2, y + 2, w - 4, h - 4, 2, 3005)} fill="url(#rw-cork-lit)" />
      <g fill={cork.shade}>
        {specks.map(([sx, sy], i) => (
          <circle
            key={i}
            cx={sx.toFixed(1)}
            cy={sy.toFixed(1)}
            r={i % 3 ? 1.5 : 2.3}
            opacity={i % 2 ? 0.8 : 0.5}
          />
        ))}
      </g>
      <g fill={cork.lit} opacity=".55">
        {specks.slice(0, 50).map(([sx, sy], i) => (
          <circle key={i} cx={(sx + 3).toFixed(1)} cy={(sy - 2).toFixed(1)} r="1.1" />
        ))}
      </g>
      {/* old pin holes: cards have been here before */}
      <g fill={C.n950} opacity=".5">
        {holes.map(([hx, hy], i) => (
          <circle key={i} cx={hx.toFixed(1)} cy={hy.toFixed(1)} r="1.6" />
        ))}
      </g>
      {/* inner shadow under the top edge of the frame */}
      <path
        d={wob(
          [
            [x + 2, y + 2],
            [x + w - 2, y + 2],
            [x + w - 2, y + 12],
            [x + 2, y + 12],
          ],
          3004,
        )}
        fill={C.n950}
        opacity=".22"
      />
      {/* rim light on the lamp side (right, bottom): on the frame's outer edge,
          just inside its ink line, so it reads as the lit edge of the wood (L6) */}
      <path
        d={wob(
          [
            [x + w + F - 3, y - F + 8],
            [x + w + F - 3, y + h + F - 3],
            [x - F + 10, y + h + F - 3],
          ],
          3050,
          { closed: false },
        )}
        stroke={C.a500}
        strokeOpacity=".75"
        strokeWidth={2.5}
        fill="none"
      />
    </g>
  );
}

/**
 * Projects (§5.8, §6.3): a small chess side table right of the desk, bare: the
 * real board (HTML) stands on it in camera mode (RoomMotion keeps it on the
 * tabletop, TABLE_SEAT in lib/room/world.ts). Mero stands behind its right end
 * (step 9, lib/room/cats.ts): the top runs on to x 2830 so her clipped bottom
 * edge is always over the table, never in the air.
 */
function SideTable() {
  return (
    <g id="sc-table">
      {/* hard floor shadow, cast away from the lamp (right) */}
      <path
        d={wob(
          [
            [2300, 1239],
            [2812, 1239],
            [2908, 1270],
            [2390, 1270],
          ],
          3999,
        )}
        fill={C.n950}
        opacity=".45"
      />
      {/* legs */}
      <path
        d={wob(
          [
            [2318, 1166],
            [2336, 1166],
            [2340, 1240],
            [2322, 1240],
          ],
          4001,
        )}
        fill={C.w800}
        {...ink}
        strokeWidth={2.5}
      />
      <path
        d={wob(
          [
            [2786, 1166],
            [2804, 1166],
            [2800, 1240],
            [2782, 1240],
          ],
          4002,
        )}
        fill={C.w800}
        {...ink}
        strokeWidth={2.5}
      />
      <path
        d={wob(
          [
            [2336, 1206],
            [2786, 1206],
          ],
          4003,
          { closed: false },
        )}
        stroke={C.ink}
        strokeWidth={5}
        fill="none"
      />
      {/* top */}
      <path
        d={wob(
          [
            [2296, 1136],
            [2820, 1136],
            [2830, 1168],
            [2286, 1168],
          ],
          4004,
        )}
        fill={C.w700}
        {...ink}
        strokeWidth={3}
      />
      <path
        d={wob(
          [
            [2290, 1138],
            [2290, 1166],
          ],
          4005,
          { closed: false },
        )}
        stroke={C.a500}
        strokeOpacity=".85"
        strokeWidth={2.5}
        fill="none"
      />
      {/* rim light on the lamp side (left) of the legs */}
      <path
        d="M2316 1170L2320 1238"
        stroke={C.a500}
        strokeOpacity=".7"
        strokeWidth={2}
        strokeLinecap="round"
      />
    </g>
  );
}

/** Contact (§5.11): an envelope propped on the window sill. */
function Envelope() {
  return (
    <g
      id="sc-envelope"
      transform="translate(24 0) rotate(-7 2080 692) translate(2080 692) scale(0.8) translate(-2080 -692)"
    >
      <path
        d={wob(
          [
            [2034, 640],
            [2122, 640],
            [2122, 694],
            [2034, 694],
          ],
          5001,
        )}
        fill={C.n950}
        opacity=".4"
        transform="translate(-6 2)"
      />
      <path
        d={wob(
          [
            [2036, 636],
            [2124, 636],
            [2124, 692],
            [2036, 692],
          ],
          5002,
        )}
        fill={C.cream50}
        {...ink}
        strokeWidth={2}
      />
      <path
        d="M2036 636 L2080 668 L2124 636"
        fill="none"
        stroke={C.ink}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      <path
        d="M2036 692 L2068 664M2124 692 L2092 664"
        fill="none"
        stroke={C.ink400}
        strokeOpacity=".6"
        strokeWidth={1.5}
        strokeLinecap="round"
      />
      <path d={wellipse(2080, 668, 8, 8, 5003, 0.6)} fill={C.a600} {...ink} strokeWidth={1.5} />
      <path d="M2120 640v48" stroke={C.a300} strokeOpacity=".6" strokeWidth={1.5} />
    </g>
  );
}
