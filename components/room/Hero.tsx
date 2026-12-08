import Image from "next/image";
import { HashLink } from "@/components/chrome/HashLink";
import type { CSSProperties } from "react";
import engraving from "@/assets/art/engraving.png";
import { Mero } from "@/components/cat/Mero";
import { ArrowDown } from "@/components/icons";
import { HeroMotion } from "./HeroMotion";
import { ROOM, RoomArt, RoomFront } from "./RoomArt";
import { RoomNote } from "./RoomNote";

/**
 * Hero: the night study with Mero asleep on the keyboard (DESIGN.md §4.4,
 * §6.3, §8.3). Server-rendered and readable with no JS; HeroMotion only adds
 * scroll-driven CSS variables (camera, wake-up, tokens).
 *
 * Layouts (CSS only, app/styles/room.css):
 *  - stack  (default; < 1024px, coarse pointer or short window): copy, then a
 *            cropped vignette of the same art (§4.4 mobile vertical walk).
 *  - wide   (≥ 1024 × 640, fine pointer): full-bleed room, copy on the plain
 *            wall at the left; pinned with a camera push-in, or static under
 *            reduced motion.
 */

// [text, world x, world y, depth 0..1, lang?, mobile?]
const TOKENS: [string, number, number, number, string?, boolean?][] = [
  [".tsx", 1224, 404, 0.8, undefined, true],
  ["200 OK", 1086, 384, 0.4, undefined, true],
  ["Nf3", 1236, 612, 0.6, undefined, true],
  ["git push", 1104, 566, 0.7],
  ["こんにちは", 1252, 456, 0.5, "ja", true],
  ["e4 e5", 1122, 602, 0.3],
];

const pct = (v: number, of: number) => `${(v / of) * 100}%`;

export function Hero({ headline, subline }: { headline: { statement: string; followUp: string }; subline: string }) {
  const { W, H, portrait: P, mero } = ROOM;
  return (
    <section id="top" aria-labelledby="hero-title" className="hero" data-pose="sleeping">
      <div className="hero__stage">
        {/* Copy first in the DOM: it is what the page is about (reading order). */}
        <div className="hero__copy frame">
          <div className="hero__copy-inner">
            <h1 id="hero-title" className="hero__title font-display text-display-xl">
              <span className="tt-a text-cream-100">{headline.statement}</span>{" "}
              <span className="tt-b tt-b--indent text-mist-400">
                <FollowUp text={headline.followUp} />
              </span>
            </h1>
            <p className="hero__subline text-body-l text-mist-300">{subline}</p>
            {/* HashLink: router-owned #hash history entry (Back/Forward stay correct) + moves focus to #work. */}
            <HashLink target="work" className="pill pill--amber hero__cta">
              See my work
              <ArrowDown aria-hidden="true" className="nudge nudge-down size-5" strokeWidth={2.25} />
            </HashLink>
          </div>
        </div>

        <div className="hero__scene">
          <div className="hero__crop">
            <div className="hero__world">
              <RoomArt className="hero__art" />

              <div
                className="hero__portrait"
                style={{
                  left: pct(P.cx - P.w / 2, W),
                  top: pct(P.cy - P.h / 2, H),
                  width: pct(P.w, W),
                }}
              >
                <Image
                  src={engraving}
                  alt="Engraving-style portrait of Abhishek"
                  sizes="(min-width: 1024px) 220px, 120px"
                  loading="eager"
                  className="hero__portrait-img"
                />
              </div>

              <Mero x={mero.x} y={mero.y} worldW={W} worldH={H} />
              <RoomFront className="hero__art hero__front" />

              <div className="hero__tokens" aria-hidden="true">
                {TOKENS.map(([t, x, y, d, lang, mobile]) => (
                  <span
                    key={t}
                    lang={lang}
                    className={`hero__token${mobile ? "" : " hero__token--wide"}`}
                    style={{ left: pct(x, W), top: pct(y, H), "--d": d } as CSSProperties}
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Notes: world units (see RoomNote). Arrow tips: just outside the frame / on Mero's fur. */}
          <RoomNote
            rotate={-4}
            delay={500}
            wide={{ x: 1036, y: 168, ax: -22, ay: 30, arrow: "hook", f: 0.8 }}
            stack={{ x: 1036, y: 120, ax: -19, ay: 35, arrow: "hook", f: 0.9 }}
          >
            me, before coffee
          </RoomNote>
          <RoomNote
            rotate={2}
            delay={900}
            wide={{ x: 476, y: 676, ax: 287, ay: -21, arrow: "swoop" }}
            stack={{ x: 866, y: 830, ax: -25, ay: -171, arrow: "curl", f: 2.4 }}
          >
            Mero, the actual boss
          </RoomNote>
        </div>

        <p className="hero__after font-display text-display-l" aria-hidden="true">
          <span className="tt-a text-cream-100">That&rsquo;s the room.</span>
          <span className="tt-b tt-b--indent text-mist-400">Here&rsquo;s what I&rsquo;ve built.</span>
        </p>
      </div>
      <HeroMotion />
    </section>
  );
}

/**
 * The follow-up breaks only between its two halves: "and code that goes / the extra mile."
 * (each half stays on one line; the last three words form the second half).
 */
function FollowUp({ text }: { text: string }) {
  const words = text.split(" ");
  if (words.length < 5) return <>{text}</>;
  const tail = words.splice(-3).join(" ");
  return (
    <>
      <span className="whitespace-nowrap">{words.join(" ")}</span> <span className="whitespace-nowrap">{tail}</span>
    </>
  );
}
