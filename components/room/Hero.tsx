import Image from "next/image";
import { HashLink } from "@/components/chrome/HashLink";
import type { CSSProperties } from "react";
import engraving from "@/assets/art/engraving.png";
import { Mero } from "@/components/cat/Mero";
import { ArrowDown } from "@/components/icons";
import { ROOM, RoomFrameArt, RoomFront } from "./RoomArt";
import { RoomNote } from "./RoomNote";

/**
 * Hero: the night study with Mero asleep on the keyboard (DESIGN.md §4.4,
 * §6.3, §8.3), the first leg of the room. Server-rendered and readable with no
 * JS; RoomMotion only adds scroll-driven CSS variables and the camera.
 *
 * Two pieces, placed by components/room/Room.tsx:
 *  - HeroCopy  the section with the h1 (held on screen while the camera pushes in)
 *  - HeroFrame the 1440 × 900 frame of the room with its HTML overlays (portrait,
 *              Mero, tokens, notes). Camera mode: a box inside the world.
 *              Stack / reduced: the cropped vignette under the copy (§4.4).
 */

// [text, frame x, frame y, depth 0..1, lang?, mobile?] — all inside the lamp light (§5.18)
const TOKENS: [string, number, number, number, string?, boolean?][] = [
  [".tsx", 1224, 404, 0.8, undefined, true],
  ["200 OK", 1086, 384, 0.4, undefined, true],
  ["Nf3", 1236, 612, 0.6, undefined, true],
  ["git push", 1104, 566, 0.7],
  ["こんにちは", 1252, 456, 0.5, "ja", true],
  ["e4 e5", 1122, 602, 0.3],
  ["SELECT *", 1290, 520, 0.45],
  ["नमस्ते", 1330, 600, 0.65, "hi"],
  ["p. 214", 1010, 360, 0.35],
];

const pct = (v: number, of: number) => `${(v / of) * 100}%`;

export function HeroCopy({
  headline,
  subline,
}: {
  headline: { statement: string; followUp: string };
  subline: string;
}) {
  return (
    <section id="top" aria-labelledby="hero-title" className="hero" data-scene="top">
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

        <p className="hero__after font-display text-display-l" aria-hidden="true">
          <span className="tt-a text-cream-100">That&rsquo;s the room.</span>
          <span className="tt-b tt-b--indent text-mist-400">Here&rsquo;s how I work.</span>
        </p>
      </div>
    </section>
  );
}

export function HeroFrame() {
  const { W, H, portrait: P, mero } = ROOM;
  return (
    <div className="hero__scene">
      <div className="hero__crop">
        <div className="hero__world">
          <RoomFrameArt className="hero__art" />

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
        stack={{ x: 866, y: 830, ax: -67, ay: -74, arrow: "curl", f: 1.3 }}
      >
        Mero, the actual boss
      </RoomNote>
    </div>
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
      <span className="whitespace-nowrap">{words.join(" ")}</span>{" "}
      <span className="whitespace-nowrap">{tail}</span>
    </>
  );
}
