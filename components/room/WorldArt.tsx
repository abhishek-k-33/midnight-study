import type { CSSProperties } from "react";
import { rng, wellipse, wob, wrect } from "@/lib/room/wobble";
import { PIECE_SHAPES } from "@/components/chess/PieceIcon";
import { BOOKSHELF, CEIL, FRAME, WORLD } from "@/lib/room/world";
import { C, RoomDefs } from "./RoomArt";

/**
 * The rest of the room around the M1 hero frame (DESIGN.md §4.4, §6.2): the
 * 2880 × 1800 world wall and floor, and the placeholder scenes for About
 * (bookshelf), Skills (cork board), Projects (chess side table) and Contact
 * (envelope on the window sill). Same style rules as RoomArt (§6.1).
 *
 * Everything is drawn ONCE, in <WorldDefs/> (a 0 × 0 sprite, never display:none:
 * Firefox drops gradients defined in hidden SVG). Views reference it with <use>:
 * the camera world (<WorldBackdrop/>) and every stack vignette (<Vignette/>).
 * Decorative: all aria-hidden.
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
          <ellipse cx="1190" cy="230" rx="380" ry="260" fill="url(#rw-pool)" opacity=".55" />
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

        <Bookshelf />
        <FloorBits />
        <CorkBoard />
        <SideTable />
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

/** Stack mode: a cropped window onto the same world (fixed aspect ratio: no layout shift). */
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
        <use href="#sc-shelf" />
        <use href="#sc-floor" />
        <use href="#sc-cork" />
        <use href="#sc-table" />
        <use href="#sc-envelope" />
      </svg>
    </div>
  );
}

/* ------------------------------------------------------------------------ */

const BOOK_FILLS = [C.teal, C.oxblood, C.sbr, C.cream200, C.n700, C.w500, C.oxblood, C.teal];

/** About (§5.10, §6.3): a tall bookshelf on the left wall. Placeholder spines; real ones in milestone 4. */
function Bookshelf() {
  const { x, y, w, h } = BOOKSHELF;
  const shelves = [790, 930, 1070, 1210];
  const rand = rng(4242);
  const books: string[] = [];
  const rims: string[] = [];
  const fills: { d: string; fill: string }[] = [];
  shelves.forEach((base, si) => {
    let bx = x + 26 + Math.floor(rand() * 10);
    while (bx < x + w - 50) {
      const bw = 14 + Math.floor(rand() * 13);
      const bh = 70 + Math.floor(rand() * 46);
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
      <Plant x={x + w - 92} y={y - 14} />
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

/** Skills (§5.7, §6.3): a cork board with index cards, piece tokens and threads. */
function CorkBoard() {
  const x = 980;
  const y = 110;
  const w = 420;
  const h = 250;
  const rand = rng(777);
  const specks = Array.from(
    { length: 60 },
    () => [x + 14 + rand() * (w - 28), y + 14 + rand() * (h - 28)] as const,
  );
  // [cx, cy, rotation]
  const cards: [number, number, number][] = [
    [1062, 196, -5],
    [1300, 186, 4],
    [1180, 286, -2],
  ];
  // piece tokens: [cx, cy, piece]
  const tokens: [number, number, "knight" | "rook" | "pawn"][] = [
    [1150, 160, "knight"],
    [1240, 250, "rook"],
    [1060, 300, "pawn"],
  ];
  return (
    <g id="sc-cork">
      <path d={wrect(x - 14, y + 10, w, h, 6, 3001)} fill={C.n950} opacity=".45" />
      <path d={wrect(x, y, w, h, 6, 3002)} fill={C.w500} {...ink} strokeWidth={3} />
      <path d={wrect(x + 12, y + 12, w - 24, h - 24, 2, 3003)} fill={cork.base} {...ink} strokeWidth={1.5} />
      <g fill={cork.shade}>
        {specks.map(([sx, sy], i) => (
          <circle
            key={i}
            cx={sx.toFixed(1)}
            cy={sy.toFixed(1)}
            r={i % 3 ? 1.6 : 2.4}
            opacity={i % 2 ? 0.8 : 0.5}
          />
        ))}
      </g>
      <path
        d={wob(
          [
            [x + 14, y + 14],
            [x + w - 14, y + 14],
            [x + w - 14, y + 30],
            [x + 14, y + 30],
          ],
          3004,
        )}
        fill={cork.lit}
        opacity=".35"
      />
      {/* threads between tokens and cards (cream, dashed) */}
      <path
        d={`M1062 196L1150 160L1300 186M1150 160L1240 250L1180 286M1060 300L1180 286`}
        fill="none"
        stroke={C.cream100}
        strokeOpacity=".7"
        strokeWidth={1.5}
        strokeDasharray="5 4"
      />
      {cards.map(([cx, cy, r], i) => (
        <g key={i} transform={`rotate(${r} ${cx} ${cy})`}>
          <path
            d={wrect(cx - 46, cy - 30, 92, 60, 2, 3010 + i)}
            fill={C.n950}
            opacity=".35"
            transform="translate(-4 3)"
          />
          <path d={wrect(cx - 46, cy - 30, 92, 60, 2, 3020 + i)} fill={C.cream50} {...ink} strokeWidth={2} />
          <path d={`M${cx - 36} ${cy - 16}h72`} stroke={C.oxblood} strokeOpacity=".5" strokeWidth={1.5} />
          <path
            d={`M${cx - 36} ${cy - 2}h60M${cx - 36} ${cy + 10}h44`}
            stroke={C.ink400}
            strokeOpacity=".55"
            strokeWidth={1.5}
            strokeLinecap="round"
          />
          <circle cx={cx} cy={cy - 24} r="5" fill={C.a400} stroke={C.ink} strokeWidth={1.5} />
        </g>
      ))}
      {tokens.map(([tx, ty, piece], i) => (
        <g key={i}>
          <path d={wellipse(tx, ty, 18, 18, 3030 + i, 0.4)} fill={C.cream100} {...ink} strokeWidth={2} />
          {/* the piece as an ink silhouette (same figurines as the site's PieceIcon) */}
          <g
            transform={`translate(${tx - 13.2} ${ty - 13.8}) scale(1.1)`}
            fill={C.ink}
            stroke={C.ink}
            strokeWidth={1.3}
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            {PIECE_SHAPES[piece]}
          </g>
          <circle cx={tx + 12} cy={ty - 13} r="3.5" fill={C.a400} stroke={C.ink} strokeWidth={1.5} />
        </g>
      ))}
      {/* rim light on the lamp side (right, bottom) */}
      <path
        d={wob(
          [
            [x + w + 2, y + 8],
            [x + w + 2, y + h + 2],
            [x + 10, y + h + 2],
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

/** Projects (§5.8, §6.3): a small chess side table right of the desk. The real board is HTML (milestone 3). */
function SideTable() {
  const tl = [2386, 1062] as const;
  const tr = [2634, 1062] as const;
  const br = [2676, 1140] as const;
  const bl = [2344, 1140] as const;
  const n = 8;
  const cells: string[] = [];
  const at = (r: number, c: number) => {
    const ly = (a: readonly [number, number], b: readonly [number, number], t: number) => [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
    ];
    const L = ly(tl, bl, r / n);
    const R = ly(tr, br, r / n);
    return ly(L as [number, number], R as [number, number], c / n);
  };
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) {
      if ((r + c) % 2 === 0) continue;
      const p = [at(r, c), at(r, c + 1), at(r + 1, c + 1), at(r + 1, c)];
      cells.push(`M${p.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join("L")}Z`);
    }
  const piece = (x: number, y: number, s: number, fill: string, seed: number) => (
    <path
      d={wob(
        [
          [x - 7 * s, y],
          [x - 5 * s, y - 14 * s],
          [x - 8 * s, y - 18 * s],
          [x, y - 30 * s],
          [x + 8 * s, y - 18 * s],
          [x + 5 * s, y - 14 * s],
          [x + 7 * s, y],
        ],
        seed,
        { amp: 0.3 },
      )}
      fill={fill}
      {...ink}
      strokeWidth={2}
    />
  );
  return (
    <g id="sc-table">
      {/* hard floor shadow, cast away from the lamp (right) */}
      <path
        d={wob(
          [
            [2300, 1239],
            [2716, 1239],
            [2812, 1270],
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
            [2686, 1166],
            [2704, 1166],
            [2700, 1240],
            [2682, 1240],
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
            [2686, 1206],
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
            [2724, 1136],
            [2734, 1168],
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
      {/* rim light on the lamp side (left) of the legs and the board */}
      <path
        d="M2316 1170L2320 1238"
        stroke={C.a500}
        strokeOpacity=".7"
        strokeWidth={2}
        strokeLinecap="round"
      />
      {/* board */}
      <path
        d={wob([tl, tr, [br[0], br[1] + 8], [bl[0], bl[1] + 8]], 4006)}
        fill={C.w500}
        {...ink}
        strokeWidth={2.5}
      />
      <path d={wob([tl, tr, br, bl], 4007)} fill={C.sqLight} {...ink} strokeWidth={2} />
      <path d={cells.join("")} fill={C.sqDark} />
      <path
        d="M2384 1065L2343 1142"
        stroke={C.a500}
        strokeOpacity=".8"
        strokeWidth={2}
        strokeLinecap="round"
      />
      {/* a few pieces, lit from the left (the lamp) */}
      {piece(2430, 1086, 1, C.cream100, 4010)}
      {piece(2512, 1104, 1.15, C.ink, 4011)}
      {piece(2590, 1084, 0.95, C.cream100, 4012)}
      {piece(2620, 1130, 1.1, C.ink, 4013)}
      <path d="M2424 1084l-1 -10M2506 1100l-1 -12" stroke={C.a500} strokeWidth={1.5} strokeLinecap="round" />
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
