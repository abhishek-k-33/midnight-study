import Image, { type StaticImageData } from "next/image";
import hello from "@/assets/mero/hello.png";
import sit from "@/assets/mero/sit.png";
import sleeping2 from "@/assets/mero/sleeping-2.png";
import sleeping from "@/assets/mero/sleeping.png";
import stretch from "@/assets/mero/stretch.png";

/**
 * Mero in the hero (DESIGN.md §7). Raster poses from pose sheet 2 with the
 * rim light baked in (tools/bake-mero.sh), stacked on one anchor point. The
 * visible pose is picked by `data-pose` on the hero (set by HeroMotion), so
 * the server render already shows the right cat and no JS is needed to see her.
 *
 * Poses: sleeping (+ sleeping-2 "boiling line" frame) → stretch → hello.
 * Reduced motion: sit (awake, still) — §8.7.
 * Decorative (§7.5): the wrapper is aria-hidden and every image has alt="".
 *
 * Size: 200 world units wide asleep, so the lamp is ≈ 2× her height (§7.2) and
 * the awake poses (drawn bigger on the sheet) are scaled to 0.88 so she does not
 * grow when she wakes. The source files are 425–521px wide; nothing is upscaled.
 */

/** World units per source pixel for the sleeping pose. */
const K = 200 / 466;
/** Awake poses are drawn larger on the sheet than the curled-up cat. */
const AWAKE = 0.88;
/** Padding (16) + cut-out margin (14) under the drawn cat, in source px. */
const FOOT = 30;

interface Pose {
  key: string;
  src: StaticImageData;
  /** Scale relative to K (sleeping-2 is drawn ~1.4% smaller than sleeping). */
  scale?: number;
  dx?: number;
  dy?: number;
  /** Loaded only when shown: `display: none` images are not fetched while lazy. */
  lazy?: boolean;
}

const POSES: Pose[] = [
  { key: "sleeping", src: sleeping },
  { key: "sleeping-2", src: sleeping2, scale: 438 / 432 },
  { key: "stretch", src: stretch, scale: AWAKE, dx: -6, dy: 2 },
  { key: "hello", src: hello, scale: AWAKE, dx: 4, dy: 3 },
  { key: "sit", src: sit, scale: AWAKE, dy: 2, lazy: true },
];

/**
 * `sizes` per layout: wide = world scale ≈ max(100vw, 160svh) / 1440 and up to
 * 1.22× camera push → ~18vw; stack ≈ 31vw. At DPR 2 this asks for the 640w
 * candidate, which the optimizer serves at the full source size.
 */
const SIZES = "(min-width: 1024px) 18vw, 31vw";

export function Mero({ x, y, worldW, worldH }: { x: number; y: number; worldW: number; worldH: number }) {
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
  return (
    <>
      {/* flat contact shadow, cast away from the lamp (§6.1): not part of the animated layer */}
      <div
        className="mero-shadow"
        aria-hidden="true"
        style={{ left: pct(x - 118, worldW), top: pct(y - 12, worldH), width: pct(214, worldW), height: pct(20, worldH) }}
      />
      <div className="mero" aria-hidden="true">
        {POSES.map((p) => {
          const k = K * (p.scale ?? 1);
          const w = p.src.width * k;
          const h = p.src.height * k;
          const left = x - w / 2 + (p.dx ?? 0);
          const top = y - h + FOOT * k + (p.dy ?? 0);
          return (
            <div
              key={p.key}
              className={`mero__pose mero__pose--${p.key}`}
              style={{ left: pct(left, worldW), top: pct(top, worldH), width: pct(w, worldW) }}
            >
              <Image
                src={p.src}
                alt=""
                sizes={SIZES}
                loading={p.lazy ? "lazy" : "eager"}
                draggable={false}
                className="mero__img"
              />
            </div>
          );
        })}
      </div>
    </>
  );
}
