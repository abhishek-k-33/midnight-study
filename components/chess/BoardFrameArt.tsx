import { C } from "@/components/room/RoomArt";
import { rng, wob, wrect } from "@/lib/room/wobble";

/**
 * The board's frame, drawn like the room (DESIGN.md §5.8, §6.1): a wobbly wooden
 * rim with a 3px ink outline, an amber rim light on the lamp side (left and top:
 * the desk lamp is up and to the left of the side table) and ink hatching on the
 * shadow side. Drawn in a 600-unit box that scales with the board; strokes keep
 * their pixel width. Static and deterministic (seeded), so server and client match.
 */
const S = 600;
const outer = wrect(1.5, 1.5, S - 3, S - 3, 9, 7101, { amp: 1.1, bend: 1.2 });
const inner = wob(
  [
    [12, 12],
    [S - 12, 12],
    [S - 12, S - 12],
    [12, S - 12],
  ],
  7102,
  { amp: 0.8 },
);
const rim = wob(
  [
    [5, S - 40],
    [4, 6],
    [S - 60, 4],
  ],
  7103,
  { amp: 0.9, closed: false },
);
/** short diagonal strokes along the right and bottom edges (the side away from the lamp) */
const hatch = (() => {
  const r = rng(7104);
  let d = "";
  for (let t = 40; t < S - 14; t += 13 + r() * 5) {
    const j = r() * 2;
    d += `M${S - 11 + j} ${t}l7 -7`; // right edge
    d += `M${t} ${S - 4 - j}l7 -7`; // bottom edge
  }
  return d;
})();

export function BoardFrameArt() {
  return (
    <svg
      className="cboard__art"
      viewBox={`0 0 ${S} ${S}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d={outer}
        fill={C.w700}
        stroke={C.ink}
        strokeWidth={3}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={hatch}
        stroke={C.ink}
        strokeOpacity={0.45}
        strokeWidth={1.25}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={rim}
        fill="none"
        stroke={C.a500}
        strokeOpacity={0.85}
        strokeWidth={2.5}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={inner}
        fill={C.w800}
        stroke={C.ink}
        strokeWidth={1.5}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
