import { wellipse, wob, wrect } from "@/lib/room/wobble";

/**
 * The hero frame of the night study (DESIGN.md §6), drawn in code.
 * One 1440 × 900 world-unit frame; the camera and the mobile crops are CSS
 * transforms on the parent, so this SVG never changes after render.
 *
 * Style rules (§6.1): ink outlines (3 / 2 / 1.5 units by object size), flat
 * palette fills with at most 3 tones, seeded wobble baked into the paths,
 * one lamp-glow gradient, flat hard shadows cast away from the lamp (the lamp
 * is on the right, so shadows fall to the left), amber-500 rim lines on the
 * lamp-facing edges.
 *
 * Decorative: `aria-hidden`. Every word a visitor needs is HTML elsewhere.
 */

export const C = {
  n950: "#070B16",
  n900: "#0D1326",
  n800: "#151E38",
  n700: "#202D50",
  n600: "#31426E",
  wallLit: "#2A2F48",
  cream50: "#F7F1E3",
  cream100: "#EFE6D2",
  cream200: "#E2D5BA",
  cream300: "#CFC0A0",
  ink: "#1E1813",
  ink400: "#7A6E5F",
  a300: "#F6C566",
  a400: "#F2C15A",
  a500: "#D9A13B",
  a600: "#C9803A",
  w800: "#2A1E19",
  w700: "#4A3426",
  w500: "#6B4A33",
  sqDark: "#75543E",
  sqLight: "#E2D5BA",
  sbr: "#C49A52",
  oxblood: "#4A2E2A",
  teal: "#2F4A47",
  mist500: "#6E7594",
} as const;

/** Where things are, shared with the HTML overlays (portrait, Mero, notes). */
export const ROOM = {
  W: 1440,
  H: 900,
  portrait: { cx: 930, cy: 244, w: 150, h: 196 },
  mero: { x: 944, y: 724 }, // bottom-centre of the cat, on the keyboard
  lamp: { x: 1150, y: 488 },
} as const;

const ink = { stroke: C.ink, strokeLinejoin: "round", strokeLinecap: "round" } as const;

/**
 * The hero frame as sprite parts, to sit inside the room's one hidden <defs>
 * (components/room/WorldArt.tsx): drawn once, shown with <use> by every view
 * (the stack vignette, the camera world, other scenes' crops).
 *   #rm-frame-bg   wall, stripes, skirting  (the camera world draws its own, wider)
 *   #rm-frame      everything in the room
 *   #rm-frame-vig  corner vignette          (stack vignette only)
 */
export function RoomDefs() {
  const { portrait: P } = ROOM;
  return (
    <>
        {/* §2.1 lamp glow, one shared definition */}
        <radialGradient id="rm-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#F6C566" stopOpacity=".55" />
          <stop offset=".35" stopColor="#F2B84B" stopOpacity=".28" />
          <stop offset=".65" stopColor="#C9803A" stopOpacity=".10" />
          <stop offset="1" stopColor="#0E1424" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="rm-wall-lit" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={C.wallLit} stopOpacity="1" />
          <stop offset="1" stopColor={C.wallLit} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="rm-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.n800} />
          <stop offset="1" stopColor={C.n900} />
        </linearGradient>
        <linearGradient id="rm-cone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F6C566" stopOpacity=".2" />
          <stop offset="1" stopColor="#F6C566" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="rm-screen" cx="0.5" cy="0.45" r="0.7">
          <stop offset="0" stopColor={C.cream100} stopOpacity=".09" />
          <stop offset="1" stopColor={C.cream100} stopOpacity="0" />
        </radialGradient>
        <radialGradient id="rm-vignette" cx="0.62" cy="0.55" r="0.75">
          <stop offset=".55" stopColor={C.n950} stopOpacity="0" />
          <stop offset="1" stopColor={C.n950} stopOpacity=".7" />
        </radialGradient>
        <pattern id="rm-stripes" width="44" height="900" patternUnits="userSpaceOnUse">
          <rect x="0" width="1.5" height="900" fill={C.cream100} fillOpacity=".06" />
          <rect x="5" width="1" height="900" fill={C.cream100} fillOpacity=".04" />
        </pattern>
        <clipPath id="rm-desk-top">
          <path d={DESK_TOP} />
        </clipPath>
        <clipPath id="rm-screen-clip">
          <rect x="834" y="410" width="220" height="146" rx="4" />
        </clipPath>

      {/* ---------------- Wall ---------------- */}
      <g id="rm-frame-bg">
        <rect width="1440" height="900" fill="url(#rm-wall)" />
        <rect width="1440" height="900" fill="url(#rm-stripes)" />
        {/* Skirting + floor (left of the desk) */}
        <rect x="0" y="868" width="1440" height="32" fill={C.n950} />
        <path d={wob([[0, 856], [800, 857], [800, 870], [0, 869]], 11)} fill={C.w800} {...ink} strokeWidth={2} />
      </g>

      <g id="rm-frame">
      {/* lamp light on the wall (spills past the frame in the camera world) */}
      <ellipse cx="1120" cy="470" rx="560" ry="430" fill="url(#rm-wall-lit)" opacity=".85" />

      {/* ---------------- Window (right wall) ---------------- */}
      <Window />

      {/* ---------------- Portrait frame (image is an HTML overlay) ---------------- */}
      {/* hanging string + nail */}
      <path
        d={wob([[P.cx - 46, P.cy - 84], [P.cx, P.cy - 140], [P.cx + 46, P.cy - 84]], 21, { closed: false, amp: 0.5 })}
        fill="none"
        stroke={C.ink400}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
      <circle cx={P.cx} cy={P.cy - 141} r="3.5" fill={C.a600} stroke={C.ink} strokeWidth={1.5} />
      {/* cast shadow (away from the lamp: left + down) */}
      <ellipse cx={P.cx - 12} cy={P.cy + 9} rx="92" ry="114" fill={C.n950} opacity=".45" />
      {/* walnut oval frame, 10px ring */}
      <path d={wellipse(P.cx, P.cy, 89, 113, 31, 0.7)} fill={C.w500} {...ink} strokeWidth={3} />
      <path d={wellipse(P.cx, P.cy, 79, 103, 32, 0.4)} fill={C.w700} {...ink} strokeWidth={1.5} />
      {/* lit side of the frame (right, facing the lamp) */}
      <path
        d={`M${P.cx + 30} ${P.cy - 100} Q${P.cx + 92} ${P.cy - 70} ${P.cx + 86} ${P.cy + 40}`}
        fill="none"
        stroke={C.a500}
        strokeWidth={1.5}
        strokeLinecap="round"
        opacity=".9"
      />
      {/* frame hatching (left, shade) */}
      <g stroke={C.ink400} strokeOpacity=".5" strokeWidth={1.5} strokeLinecap="round">
        <path d={`M${P.cx - 84} ${P.cy + 10}l-4 10M${P.cx - 80} ${P.cy + 28}l-5 9M${P.cx - 74} ${P.cy + 46}l-5 8`} />
      </g>

      {/* ---------------- Shelf with books (hint of the bookshelf) ---------------- */}
      <Shelf />

      {/* ---------------- Lamp light on the wall (behind objects) ---------------- */}
      <ellipse cx={ROOM.lamp.x} cy={ROOM.lamp.y + 80} rx="520" ry="430" fill="url(#rm-glow)" />

      {/* ---------------- Monitor ---------------- */}
      <Monitor />

      {/* ---------------- Desk ---------------- */}
      <Desk />

      {/* ---------------- Light cone from the shade ---------------- */}
      <path d="M1118 492 L1180 548 L1230 738 L800 738 Z" fill="url(#rm-cone)" />

      {/* ---------------- Objects on the desk ---------------- */}
      <Paper />
      <Keyboard />
      <g transform="translate(266 -14)">
        <Mug />
      </g>
      <RecordPlayer />
      <DeskEnd />
      <Lamp />
      </g>

      {/* Corners sink into night */}
      <rect id="rm-frame-vig" width="1440" height="900" fill="url(#rm-vignette)" />
    </>
  );
}

/** The hero frame on its own (stack vignette): 1440 × 900, from the sprite parts. */
export function RoomFrameArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 1440 900" preserveAspectRatio="none" className={className} aria-hidden="true" focusable="false">
      <use href="#rm-frame-bg" />
      <use href="#rm-frame" />
      <use href="#rm-frame-vig" />
    </svg>
  );
}

/* ------------------------------------------------------------------------ */

const DESK_TOP = wob(
  [
    [796, 648],
    [1520, 646],
    [1520, 740],
    [768, 742],
  ],
  51,
);

function Desk() {
  return (
    <g>
      {/* top surface */}
      <path d={DESK_TOP} fill={C.w700} {...ink} strokeWidth={3} />
      {/* pool of lamp light on the desk top (lit tone, flat) */}
      <g clipPath="url(#rm-desk-top)">
        <ellipse cx="1080" cy="708" rx="300" ry="58" fill={C.w500} />
        <ellipse cx="1090" cy="708" rx="170" ry="34" fill="#7A5638" opacity=".55" />
        {/* grain lines */}
        <g fill="none" stroke={C.w800} strokeWidth={1.5} strokeLinecap="round" opacity=".7">
          <path d={wob([[820, 672], [1000, 670]], 53, { closed: false })} />
          <path d={wob([[1250, 668], [1420, 666]], 54, { closed: false })} />
          <path d={wob([[880, 724], [1060, 722]], 55, { closed: false })} />
        </g>
      </g>
      {/* front edge highlight */}
      <path d={wob([[770, 742], [1520, 740]], 57, { closed: false })} stroke={C.a500} strokeOpacity=".55" strokeWidth={2} fill="none" />
      {/* front apron */}
      <path d={wob([[768, 742], [1520, 740], [1520, 900], [768, 900]], 58)} fill={C.w800} {...ink} strokeWidth={3} />
      {/* left pedestal drawers */}
      <path d={wrect(792, 762, 196, 52, 6, 59)} fill={C.w700} {...ink} strokeWidth={2} />
      <path d={wrect(792, 826, 196, 60, 6, 60)} fill={C.w700} {...ink} strokeWidth={2} />
      <path d="M872 788h36M872 856h36" stroke={C.ink} strokeWidth={4} strokeLinecap="round" />
      <path d="M873 786h34" stroke={C.a500} strokeOpacity=".5" strokeWidth={1.5} strokeLinecap="round" />
      {/* kneehole in shadow */}
      <path d={wob([[1008, 756], [1262, 756], [1262, 900], [1008, 900]], 61)} fill={C.n950} opacity=".75" />
      {/* right pedestal */}
      <path d={wrect(1282, 762, 170, 52, 6, 62)} fill={C.w700} {...ink} strokeWidth={2} />
      <path d="M1352 788h36" stroke={C.ink} strokeWidth={4} strokeLinecap="round" />
      {/* hatching on the shaded left end */}
      <g stroke={C.ink400} strokeOpacity=".5" strokeWidth={1.5} strokeLinecap="round">
        <path d="M778 760l-4 12M786 770l-4 12M778 790l-4 12" />
      </g>
    </g>
  );
}

function Window() {
  const x = 1270;
  const y = 96;
  const w = 142;
  const h = 214;
  return (
    <g>
      <path d={wrect(x - 12, y - 12, w + 24, h + 24, 6, 71)} fill={C.w700} {...ink} strokeWidth={3} />
      <path d={wrect(x, y, w, h, 3, 72)} fill={C.n950} {...ink} strokeWidth={2} />
      {/* a few stars + a thin cloud of light pollution at the bottom */}
      <rect x={x} y={y + h - 60} width={w} height="60" fill={C.n800} opacity=".55" />
      <g fill={C.cream100}>
        <path d="M1300 128l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" opacity=".9" />
        <circle cx="1386" cy="150" r="1.8" opacity=".8" />
        <circle cx="1328" cy="246" r="1.5" opacity=".6" />
      </g>
      {/* muntins */}
      <path d={wob([[x + w / 2, y], [x + w / 2, y + h]], 73, { closed: false })} stroke={C.ink} strokeWidth={5} />
      <path d={wob([[x, y + h / 2 - 8], [x + w, y + h / 2 - 8]], 74, { closed: false })} stroke={C.ink} strokeWidth={5} />
      <path d={wob([[x + w / 2 - 1.5, y], [x + w / 2 - 1.5, y + h]], 75, { closed: false })} stroke={C.w500} strokeWidth={1.5} />
      {/* sill */}
      <path d={wrect(x - 22, y + h + 10, w + 44, 14, 4, 76)} fill={C.w500} {...ink} strokeWidth={2.5} />
      <path d={wob([[x - 24, y + h + 26], [x + w + 22, y + h + 26], [x + w + 22, y + h + 34], [x - 24, y + h + 34]], 77)} fill={C.n950} opacity=".45" />
    </g>
  );
}

function Shelf() {
  // books: [x, width, height, fill, lean]
  const books: [number, number, number, string, number][] = [
    [1062, 18, 78, C.teal, 0],
    [1081, 14, 86, C.oxblood, 0],
    [1096, 10, 70, C.sbr, 0],
    [1107, 20, 80, C.cream200, 0],
    [1128, 16, 88, C.n700, 0],
    [1145, 18, 74, C.oxblood, 0],
    [1170, 17, 72, C.teal, 14],
  ];
  const base = 322;
  return (
    <g>
      {/* shadow of the books on the wall */}
      <path d={wob([[1050, base - 70], [1170, base - 90], [1180, base], [1050, base]], 80)} fill={C.n950} opacity=".3" />
      {books.map(([x, w, h, fill, lean], i) => (
        <g key={i} transform={lean ? `rotate(${lean} ${x} ${base})` : undefined}>
          <path d={wrect(x, base - h, w, h, 2, 81 + i, { amp: 0.4 })} fill={fill} {...ink} strokeWidth={2} />
          <path
            d={`M${x + 3} ${base - h + 10}h${w - 6}M${x + 3} ${base - 12}h${w - 6}`}
            stroke={C.a600}
            strokeOpacity=".7"
            strokeWidth={2}
          />
          {i > 2 && (
            <path d={`M${x + w - 1.5} ${base - h + 3}v${h - 6}`} stroke={C.a500} strokeOpacity=".8" strokeWidth={1.5} />
          )}
        </g>
      ))}
      {/* small brass bookend / chess king on the shelf */}
      <path
        d={wob([[1204, base], [1206, base - 20], [1201, base - 26], [1210, base - 44], [1219, base - 26], [1214, base - 20], [1216, base]], 90, { amp: 0.4 })}
        fill={C.cream200}
        {...ink}
        strokeWidth={2}
      />
      <path d="M1210 279v-8M1206 275h8" stroke={C.ink} strokeWidth={2} strokeLinecap="round" />
      {/* board + brackets */}
      <path d={wrect(1040, base, 196, 14, 3, 91)} fill={C.w500} {...ink} strokeWidth={3} />
      <path d={wob([[1042, base + 12], [1234, base + 12], [1234, base + 14], [1042, base + 14]], 92)} fill={C.w700} />
      <path d={wob([[1064, base + 14], [1064, base + 40], [1090, base + 14]], 93)} fill={C.w700} {...ink} strokeWidth={2} />
      <path d={wob([[1212, base + 14], [1212, base + 40], [1186, base + 14]], 94)} fill={C.w700} {...ink} strokeWidth={2} />
      <path d={wob([[1036, base + 16], [1230, base + 16], [1220, base + 26], [1030, base + 26]], 95)} fill={C.n950} opacity=".35" />
    </g>
  );
}

function Monitor() {
  return (
    <g>
      {/* cast shadow on the wall */}
      <path d={wrect(806, 412, 244, 176, 10, 100)} fill={C.n950} opacity=".45" />
      {/* stand */}
      <path d={wob([[932, 570], [956, 570], [960, 646], [928, 646]], 101)} fill={C.n700} {...ink} strokeWidth={2.5} />
      <path d={wellipse(944, 652, 50, 9, 102, 0.4)} fill={C.n700} {...ink} strokeWidth={2.5} />
      {/* bezel */}
      <path d={wrect(820, 396, 248, 176, 12, 103)} fill={C.n700} {...ink} strokeWidth={3} />
      {/* screen */}
      <rect x="834" y="410" width="220" height="146" rx="4" fill={C.n900} />
      <g clipPath="url(#rm-screen-clip)">
        <rect x="834" y="410" width="220" height="146" fill="url(#rm-screen)" />
        {/* code lines */}
        <g strokeLinecap="round" strokeWidth={4}>
          {CODE.map(([x, y, w, c, o], i) => (
            <path key={i} d={`M${x} ${y}h${w}`} stroke={c} strokeOpacity={o} />
          ))}
        </g>
        {/* caret */}
        <rect x="930" y="512" width="2" height="10" fill={C.a400} opacity=".8" />
      </g>
      <path d={wrect(834, 410, 220, 146, 4, 104, { amp: 0.3 })} fill="none" {...ink} strokeWidth={1.5} />
      {/* rim on the lamp side */}
      <path d={wob([[1068, 412], [1068, 560]], 105, { closed: false })} stroke={C.a500} strokeWidth={1.5} fill="none" />
      <circle cx="944" cy="564" r="2" fill={C.a400} opacity=".7" />
    </g>
  );
}

// [x, y, width, colour, opacity]
const CODE: [number, number, number, string, number][] = [
  [848, 426, 30, C.a400, 0.55],
  [884, 426, 54, C.cream100, 0.28],
  [848, 440, 20, C.mist500, 0.6],
  [874, 440, 70, C.cream100, 0.2],
  [862, 454, 42, C.a400, 0.45],
  [910, 454, 60, C.cream100, 0.22],
  [862, 468, 92, C.cream100, 0.18],
  [876, 482, 36, C.mist500, 0.6],
  [918, 482, 48, C.a400, 0.4],
  [862, 496, 28, C.cream100, 0.22],
  [848, 510, 16, C.mist500, 0.6],
  [870, 510, 54, C.cream100, 0.25],
  [848, 538, 66, C.mist500, 0.4],
];

function Keyboard() {
  return (
    <g>
      <path d={wob([[838, 704], [1052, 702], [1064, 734], [826, 736]], 110)} fill={C.n950} opacity=".45" transform="translate(-8 4)" />
      <path d={wob([[840, 694], [1050, 692], [1062, 726], [828, 728]], 111)} fill={C.n700} {...ink} strokeWidth={2.5} />
      <path d={wob([[828, 728], [1062, 726], [1062, 732], [828, 734]], 112)} fill={C.n800} {...ink} strokeWidth={2} />
      {/* keys (rows) */}
      <g stroke={C.n600} strokeWidth={4} strokeLinecap="round">
        <path d="M850 701h188M846 710h196M842 719h204" strokeDasharray="10 5" />
      </g>
    </g>
  );
}

function Mug() {
  return (
    <g>
      <path d={wob([[786, 646], [826, 646], [822, 690], [790, 690]], 120)} fill={C.n950} opacity=".4" transform="translate(-10 4)" />
      <path d={wob([[790, 640], [828, 640], [824, 688], [794, 688]], 121)} fill={C.cream200} {...ink} strokeWidth={2} />
      <path d="M827 652c14 0 14 22 -2 24" fill="none" stroke={C.ink} strokeWidth={2.5} strokeLinecap="round" />
      <path d={wellipse(809, 640, 19, 4.5, 122, 0.3)} fill={C.w800} {...ink} strokeWidth={2} />
      {/* steam (static) */}
      <path d="M802 628c-6-8 6-12 0-22M814 626c-6-8 6-12 0-22" fill="none" stroke={C.cream100} strokeOpacity=".25" strokeWidth={1.5} strokeLinecap="round" />
      <path d="M820 650l2 34" stroke={C.a500} strokeOpacity=".7" strokeWidth={1.5} strokeLinecap="round" />
      {/* hatch on the dark side */}
      <path d="M796 660l-2 6M797 670l-2 6" stroke={C.ink400} strokeOpacity=".6" strokeWidth={1.5} strokeLinecap="round" />
    </g>
  );
}

function Paper() {
  return (
    <g transform="translate(774 740) scale(0.86) translate(-770 -734) rotate(-6 800 712)">
      <path d={wob([[772, 694], [840, 694], [846, 734], [768, 734]], 130)} fill={C.n950} opacity=".4" transform="translate(-6 3)" />
      <path d={wob([[774, 692], [842, 692], [848, 732], [770, 732]], 131)} fill={C.cream50} {...ink} strokeWidth={2} />
      <g stroke={C.ink400} strokeOpacity=".55" strokeWidth={1.5} strokeLinecap="round">
        <path d="M782 702h44M781 710h52M780 718h36" />
      </g>
      {/* pencil */}
      <path d={wob([[790, 726], [850, 714], [852, 719], [792, 731]], 132, { amp: 0.3 })} fill={C.a400} {...ink} strokeWidth={1.5} />
      <path d="M850 714l8 1-6 4z" fill={C.cream200} stroke={C.ink} strokeWidth={1.5} strokeLinejoin="round" />
    </g>
  );
}

function RecordPlayer() {
  return (
    <g>
      <path d={wob([[1084, 680], [1236, 680], [1246, 730], [1074, 730]], 140)} fill={C.n950} opacity=".45" transform="translate(-14 4)" />
      {/* top */}
      <path d={wob([[1092, 664], [1232, 664], [1246, 702], [1080, 702]], 141)} fill={C.cream100} {...ink} strokeWidth={2.5} />
      {/* front */}
      <path d={wob([[1080, 702], [1246, 702], [1246, 724], [1080, 724]], 142)} fill={C.cream200} {...ink} strokeWidth={2.5} />
      <circle cx="1100" cy="713" r="3.5" fill={C.a600} stroke={C.ink} strokeWidth={1.5} />
      <path d="M1222 713h12" stroke={C.ink} strokeWidth={2} strokeLinecap="round" />
      {/* platter + record */}
      <path d={wellipse(1156, 682, 52, 13, 143, 0.4)} fill={C.ink} />
      <ellipse cx="1156" cy="682" rx="36" ry="9" fill="none" stroke={C.n600} strokeWidth={1} />
      <ellipse cx="1156" cy="682" rx="13" ry="3.6" fill={C.a600} />
      <circle cx="1156" cy="682" r="1.4" fill={C.ink} />
      {/* tonearm */}
      <circle cx="1224" cy="672" r="4" fill={C.cream300} stroke={C.ink} strokeWidth={1.5} />
      <path d="M1224 672 L1196 690" stroke={C.ink} strokeWidth={3} strokeLinecap="round" />
      <path d="M1196 690l-6 2" stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
      {/* lit edge (lamp is up-right) */}
      <path d="M1094 665 L1230 665" stroke={C.a300} strokeOpacity=".7" strokeWidth={1.5} strokeLinecap="round" />
    </g>
  );
}

function DeskEnd() {
  // Right end of the desk: a chess scoresheet and a pencil cup (the chessboard
  // itself lives on the side table, the Projects scene). Lamp is to the left.
  const pencils: [number, number, string, number][] = [
    // [top x, top y, fill, seed]
    [1428, 622, C.a400, 171],
    [1446, 616, C.sbr, 172],
    [1462, 630, C.cream200, 173],
  ];
  return (
    <g>
      {/* scoresheet */}
      <path d={wob([[1364, 700], [1430, 694], [1444, 732], [1356, 738]], 170)} fill={C.n950} opacity=".4" transform="translate(6 2)" />
      <path d={wob([[1362, 696], [1430, 690], [1442, 728], [1354, 734]], 174)} fill={C.cream50} {...ink} strokeWidth={2} />
      <g stroke={C.ink400} strokeOpacity=".6" strokeWidth={1.2} strokeLinecap="round">
        <path d="M1366 704l58-5M1365 712l61-5M1363 720l64-5" />
        <path d="M1392 699l-3 31" strokeOpacity=".4" />
      </g>
      <path d="M1370 703h14M1396 701h18M1369 711h12M1398 709h16" stroke={C.ink} strokeOpacity=".75" strokeWidth={1.2} strokeLinecap="round" />
      {/* pencil cup: cast shadow to the right, rim light on the left */}
      <path d={wob([[1446, 712], [1490, 712], [1500, 724], [1452, 724]], 175)} fill={C.n950} opacity=".45" />
      {pencils.map(([px, py, fill, seed]) => (
        <g key={seed}>
          <path
            d={wob([[px - 3.5, py + 6], [px + 3.5, py + 6], [1445 + (px - 1445) * 0.4 + 3.5, 676], [1445 + (px - 1445) * 0.4 - 3.5, 676]], seed, { amp: 0.2 })}
            fill={fill}
            {...ink}
            strokeWidth={1.8}
          />
          <path d={`M${px - 3.5} ${py + 6}L${px} ${py - 4}L${px + 3.5} ${py + 6}Z`} fill={C.cream200} {...ink} strokeWidth={1.5} />
        </g>
      ))}
      <path d={wob([[1424, 674], [1466, 674], [1462, 716], [1428, 716]], 176)} fill={C.teal} {...ink} strokeWidth={2.5} />
      <path d={wellipse(1445, 674, 21, 5, 177, 0.3)} fill={C.n950} {...ink} strokeWidth={2} />
      <path d="M1429 680L1432 712" stroke={C.a500} strokeOpacity=".8" strokeWidth={2} strokeLinecap="round" />
    </g>
  );
}

function Lamp() {
  return (
    <g>
      {/* base shadow */}
      <ellipse cx="1300" cy="716" rx="48" ry="9" fill={C.n950} opacity=".5" />
      {/* base */}
      <path d={wellipse(1318, 710, 40, 10, 160, 0.4)} fill={C.ink} />
      <path d="M1292 706 Q1318 688 1344 706" fill={C.ink} stroke={C.ink} strokeWidth={3} strokeLinejoin="round" />
      <path d="M1300 698 Q1318 690 1336 698" fill="none" stroke={C.a500} strokeOpacity=".6" strokeWidth={1.5} strokeLinecap="round" />
      {/* arms */}
      <g fill="none" strokeLinecap="round">
        <path d={wob([[1318, 694], [1272, 534]], 161, { closed: false })} stroke={C.ink} strokeWidth={7} />
        <path d={wob([[1272, 534], [1196, 470]], 162, { closed: false })} stroke={C.ink} strokeWidth={7} />
        {/* springs */}
        <path d="M1308 690 L1264 546" stroke={C.ink} strokeWidth={2} strokeDasharray="3 3" />
        <path d="M1266 524 L1200 466" stroke={C.ink} strokeWidth={2} strokeDasharray="3 3" />
        {/* lit edges */}
        <path d="M1322 690 L1277 534" stroke={C.a500} strokeOpacity=".55" strokeWidth={1.5} />
      </g>
      <circle cx="1272" cy="534" r="7" fill={C.ink} />
      <circle cx="1272" cy="534" r="2.5" fill={C.a600} />
      {/* head: shade points down-left at the keyboard */}
      <g transform="translate(1196 468) rotate(132)">
        {/* back cap */}
        <path d={wellipse(4, 0, 12, 14, 163, 0.3)} fill={C.ink} />
        {/* shade outside */}
        <path d={wob([[0, -15], [70, -42], [70, 42], [0, 15]], 164, { amp: 0.4 })} fill={C.a600} {...ink} strokeWidth={3} />
        {/* shade lit inside rim */}
        <path d={wellipse(70, 0, 11, 42, 165, 0.3)} fill={C.a300} {...ink} strokeWidth={2.5} />
        {/* bulb */}
        <circle cx="66" cy="0" r="12" fill={C.a300} stroke={C.a500} strokeWidth={1.5} />
        {/* shading stripe on the shade */}
        <path d="M14 -16 L62 -36" stroke={C.ink} strokeOpacity=".35" strokeWidth={4} strokeLinecap="round" />
        <path d="M14 10 L60 30" stroke={C.a300} strokeOpacity=".6" strokeWidth={2} strokeLinecap="round" />
      </g>
      {/* bulb glow */}
      <circle cx={ROOM.lamp.x} cy={ROOM.lamp.y + 30} r="60" fill="url(#rm-glow)" />
    </g>
  );
}

/**
 * Foreground strip drawn ABOVE Mero: the keyboard's front key row and lip.
 * The awake poses are cut flat at the bottom; this makes that cut read as
 * "sitting behind the keyboard", and the sleeping cat reads as lying on it.
 */
export function RoomFront({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 1440 900" preserveAspectRatio="none" className={className} aria-hidden="true" focusable="false">
      <path d={wob([[834, 716], [1056, 714], [1062, 726], [828, 728]], 113)} fill={C.n700} {...ink} strokeWidth={2.5} />
      <path d="M846 721h196" stroke={C.n600} strokeWidth={4} strokeLinecap="round" strokeDasharray="10 5" />
      <path d={wob([[828, 728], [1062, 726], [1062, 732], [828, 734]], 112)} fill={C.n800} {...ink} strokeWidth={2} />
      <path d="M840 716.5 L1052 714.5" stroke={C.a500} strokeOpacity=".35" strokeWidth={1.5} strokeLinecap="round" />
    </svg>
  );
}
