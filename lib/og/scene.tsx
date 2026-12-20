import type { ReactNode } from "react";

/**
 * Pieces of the 1200 × 630 share images (ImageResponse: flexbox and inline SVG
 * only, no CSS variables, so the DESIGN.md tokens are copied here as hex).
 * The backdrop is one SVG: a night study, a desk along the bottom, an
 * angle-poise lamp throwing an amber pool of light (the site's --lamp-glow).
 */

export const OG_SIZE = { width: 1200, height: 630 };

export const C = {
  night950: "#070b16",
  night900: "#0d1326",
  night800: "#151e38",
  night700: "#202d50",
  mist300: "#c7d0e4",
  mist400: "#8e9bb8",
  cream50: "#f7f1e3",
  cream100: "#efe6d2",
  cream200: "#e2d5ba",
  cream300: "#cfc0a0",
  ink900: "#1e1813",
  ink700: "#3d352c",
  ink500: "#5c5145",
  amber300: "#f6c566",
  amber400: "#f2c15a",
  amber500: "#d9a13b",
  amber600: "#c9803a",
  wood800: "#2a1e19",
  wood700: "#4a3426",
  oxblood: "#4a2e2a",
  teal: "#2f4a47",
  sbr: "#c49a52",
} as const;

export const FONT = {
  display: "Fraunces",
  sans: "Instrument Sans",
  mono: "IBM Plex Mono",
} as const;

const DESK_Y = 522;

/** A few faint stars through the dark: fixed positions, so every build draws the same image. */
const STARS: [number, number, number][] = [
  [668, 58, 1.4],
  [742, 112, 1],
  [812, 46, 1.2],
  [604, 150, 0.9],
  [880, 92, 1],
  [1130, 54, 1.3],
  [1168, 128, 0.9],
  [706, 196, 0.8],
  [560, 40, 1],
  [1060, 30, 0.9],
];

interface BackdropProps {
  /** x of the lamp shade's centre; the light falls below it. */
  lampX: number;
}

/** Night wall, stars, the desk, two books with the lamp on them, and its light. */
export function Backdrop({ lampX: x }: BackdropProps) {
  const baseX = x + 112;
  return (
    <svg
      width={OG_SIZE.width}
      height={OG_SIZE.height}
      viewBox={`0 0 ${OG_SIZE.width} ${OG_SIZE.height}`}
      style={{ position: "absolute", left: 0, top: 0 }}
    >
      <defs>
        <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.night800} />
          <stop offset="1" stopColor={C.night950} />
        </linearGradient>
        <radialGradient id="glow" cx={x} cy={318} r={470} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#f6c566" stopOpacity="0.5" />
          <stop offset="0.3" stopColor="#f2b84b" stopOpacity="0.24" />
          <stop offset="0.62" stopColor="#c9803a" stopOpacity="0.08" />
          <stop offset="1" stopColor="#0e1424" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="cone" x1="0" y1="300" x2="0" y2={DESK_Y} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#f6c566" stopOpacity="0.22" />
          <stop offset="1" stopColor="#f6c566" stopOpacity="0.03" />
        </linearGradient>
        <linearGradient id="desk" x1="0" y1={DESK_Y} x2="0" y2="630" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={C.wood700} />
          <stop offset="0.18" stopColor={C.wood800} />
          <stop offset="1" stopColor="#140e0c" />
        </linearGradient>
        <radialGradient id="pool" cx={x} cy={DESK_Y + 6} r={330} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#f6c566" stopOpacity="0.34" />
          <stop offset="1" stopColor="#f6c566" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="edge" x1="0" y1="0" x2="1200" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={C.amber500} stopOpacity="0.08" />
          <stop offset={String(x / 1200)} stopColor={C.amber300} stopOpacity="0.85" />
          <stop offset="1" stopColor={C.amber500} stopOpacity="0.2" />
        </linearGradient>
      </defs>

      <rect width="1200" height="630" fill="url(#wall)" />
      {STARS.map(([sx, sy, r]) => (
        <circle key={`${sx}-${sy}`} cx={sx} cy={sy} r={r} fill={C.mist300} opacity="0.45" />
      ))}
      <rect width="1200" height="630" fill="url(#glow)" />
      <polygon
        points={`${x - 76},300 ${x + 76},300 ${x + 270},${DESK_Y} ${x - 270},${DESK_Y}`}
        fill="url(#cone)"
      />

      {/* desk */}
      <rect y={DESK_Y} width="1200" height={630 - DESK_Y} fill="url(#desk)" />
      <rect y={DESK_Y} width="1200" height={110} fill="url(#pool)" />
      <rect y={DESK_Y} width="1200" height="2" fill="url(#edge)" />

      {/* two books, lying flat, under the lamp's base */}
      <rect x={baseX - 78} y={DESK_Y - 20} width="156" height="20" rx="2" fill={C.oxblood} />
      <rect x={baseX - 78} y={DESK_Y - 20} width="156" height="2" fill={C.amber300} opacity="0.35" />
      <rect x={baseX + 58} y={DESK_Y - 18} width="14" height="16" fill={C.sbr} opacity="0.75" />
      <rect x={baseX - 66} y={DESK_Y - 38} width="134" height="18" rx="2" fill={C.teal} />
      <rect x={baseX - 66} y={DESK_Y - 38} width="134" height="2" fill={C.amber300} opacity="0.4" />

      {/* lamp: base, arm, shade, bulb */}
      <ellipse cx={baseX} cy={DESK_Y - 42} rx="44" ry="8" fill={C.ink900} />
      <rect x={baseX - 38} y={DESK_Y - 50} width="76" height="9" rx="4" fill={C.ink900} />
      <path
        d={`M${baseX} ${DESK_Y - 50} L${x + 150} 176 L${x + 18} 232`}
        fill="none"
        stroke={C.ink900}
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={`M${baseX + 3} ${DESK_Y - 52} L${x + 153} 178`}
        stroke={C.amber500}
        strokeWidth="2"
        opacity="0.5"
      />
      <circle cx={x + 150} cy={176} r="8" fill={C.ink900} stroke={C.amber600} strokeWidth="1.5" />
      <path d={`M${x - 30} 232 L${x + 30} 232 L${x + 80} 300 L${x - 80} 300 Z`} fill={C.night700} />
      <path d={`M${x + 30} 232 L${x + 80} 300`} stroke={C.amber400} strokeWidth="2" opacity="0.6" />
      <ellipse cx={x} cy={300} rx="78" ry="9" fill={C.amber300} />
      <ellipse cx={x} cy={300} rx="40" ry="5" fill="#fff6dc" />
    </svg>
  );
}

/**
 * Mero, the black cat: a seated silhouette drawn simply, lit from the lamp side
 * by an amber copy just behind it, with amber eyes. `scale` 1 ≈ 200px tall;
 * (x, y) is the bottom-left of the paws, standing on the desk.
 */
export function Mero({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  const w = 190 * scale;
  const h = 210 * scale;
  const body = (fill: string) => (
    <g fill={fill}>
      <path d="M33 42 L28 4 L58 26 Z" />
      <path d="M70 24 L98 4 L96 44 Z" />
      <ellipse cx="63" cy="52" rx="38" ry="33" />
      <path d="M42 74 C20 102 10 152 16 208 L124 208 C130 166 116 112 88 78 Z" />
      <ellipse cx="100" cy="174" rx="36" ry="36" />
      <ellipse cx="40" cy="205" rx="15" ry="6" />
      <ellipse cx="70" cy="205" rx="15" ry="6" />
      <path
        d="M122 204 C166 206 182 176 168 146 C160 130 168 114 182 110"
        fill="none"
        stroke={fill}
        strokeWidth="13"
        strokeLinecap="round"
      />
    </g>
  );
  return (
    <svg width={w} height={h} viewBox="0 0 190 210" style={{ position: "absolute", left: x, top: y - h }}>
      <g transform="translate(3 -2)" opacity="0.8">
        {body(C.amber400)}
      </g>
      {body("#05070e")}
      <ellipse cx="48" cy="54" rx="7" ry="5" fill={C.amber400} />
      <ellipse cx="78" cy="54" rx="7" ry="5" fill={C.amber400} />
      <ellipse cx="49" cy="54" rx="1.7" ry="4.4" fill={C.ink900} />
      <ellipse cx="79" cy="54" rx="1.7" ry="4.4" fill={C.ink900} />
    </svg>
  );
}

/** Mono caps label, the site's `.label` style. */
export function Label({
  children,
  color = C.amber400,
  size = 20,
}: {
  children: ReactNode;
  color?: string;
  size?: number;
}) {
  return (
    <div
      style={{
        display: "flex",
        fontFamily: FONT.mono,
        fontSize: size,
        letterSpacing: size * 0.18,
        textTransform: "uppercase",
        color,
      }}
    >
      {children}
    </div>
  );
}

/** The full-size frame every image starts from. */
export function Frame({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        position: "relative",
        display: "flex",
        width: "100%",
        height: "100%",
        backgroundColor: C.night900,
        fontFamily: FONT.sans,
        color: C.cream50,
      }}
    >
      {children}
    </div>
  );
}
