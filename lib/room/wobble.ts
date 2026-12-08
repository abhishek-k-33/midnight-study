/**
 * Hand-drawn wobble for the room art (DESIGN.md §6.1).
 *
 * Paths are built from simple shapes, then every vertex is nudged by a small
 * seeded amount (±0.6 world units by default) and every long edge gets one tiny
 * bend. The output is deterministic (same seed → same path), so server and
 * client renders match and the art never "boils" between page loads.
 * No SVG displacement filters are used: the wobble is baked into the path data.
 */

export type Pt = readonly [number, number];

/** mulberry32: tiny seeded PRNG, returns floats in [0, 1). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const r1 = (n: number) => Math.round(n * 10) / 10;

interface Opts {
  /** Max vertex jitter in world units. */
  amp?: number;
  /** Max sideways bend of an edge's midpoint, as a fraction of 1 unit per 100 units of length. */
  bend?: number;
  /** Edges shorter than this stay straight. */
  minBend?: number;
  closed?: boolean;
}

/**
 * Polyline / polygon with jittered vertices and a gentle bend on long edges.
 * Returns SVG path data.
 */
export function wob(points: readonly Pt[], seed: number, opts: Opts = {}): string {
  const { amp = 0.6, bend = 0.9, minBend = 40, closed = true } = opts;
  const rand = rng(seed);
  const j = () => (rand() * 2 - 1) * amp;
  const pts = points.map(([x, y]) => [x + j(), y + j()] as const);
  let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
  const n = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[(i + 1) % pts.length];
    const len = Math.hypot(bx - ax, by - ay);
    if (len < minBend) {
      d += `L${r1(bx)} ${r1(by)}`;
      continue;
    }
    // One tiny bend: control point at the midpoint, pushed sideways.
    const off = (rand() * 2 - 1) * bend * Math.min(2.4, len / 100);
    const nx = -(by - ay) / len;
    const ny = (bx - ax) / len;
    const cx = (ax + bx) / 2 + nx * off * 2;
    const cy = (ay + by) / 2 + ny * off * 2;
    d += `Q${r1(cx)} ${r1(cy)} ${r1(bx)} ${r1(by)}`;
  }
  return closed ? `${d}Z` : d;
}

/** Rounded rectangle with wobble. Corners are cut into short chamfers so they read as rounded at room scale. */
export function wrect(x: number, y: number, w: number, h: number, r: number, seed: number, opts?: Opts) {
  const k = r * 0.3; // inner chamfer point, makes a soft 3-point corner
  const pts: Pt[] = [
    [x + r, y],
    [x + w - r, y],
    [x + w - k, y + k],
    [x + w, y + r],
    [x + w, y + h - r],
    [x + w - k, y + h - k],
    [x + w - r, y + h],
    [x + r, y + h],
    [x + k, y + h - k],
    [x, y + h - r],
    [x, y + r],
    [x + k, y + k],
  ];
  return wob(pts, seed, opts);
}

/** Ellipse with a slightly uneven outline (12-point, quadratic smoothing). */
export function wellipse(cx: number, cy: number, rx: number, ry: number, seed: number, amp = 0.6) {
  const rand = rng(seed);
  const N = 16;
  const pts: [number, number][] = [];
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2;
    const f = 1 + ((rand() * 2 - 1) * amp) / Math.max(rx, ry);
    pts.push([cx + Math.cos(t) * rx * f, cy + Math.sin(t) * ry * f]);
  }
  // Smooth closed curve through midpoints (each vertex is a control point).
  const mid = (a: readonly number[], b: readonly number[]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(pts[N - 1], pts[0]);
  let d = `M${r1(m0[0])} ${r1(m0[1])}`;
  for (let i = 0; i < N; i++) {
    const p = pts[i];
    const m = mid(p, pts[(i + 1) % N]);
    d += `Q${r1(p[0])} ${r1(p[1])} ${r1(m[0])} ${r1(m[1])}`;
  }
  return `${d}Z`;
}
