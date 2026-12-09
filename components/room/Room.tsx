import type { NAV } from "@/components/chrome/nav";
import type { Site } from "@/lib/content/schemas";
import { HeroCopy, HeroFrame } from "./Hero";
import { RoomMotion } from "./RoomMotion";
import { Scene, type SceneCopy } from "./Scene";
import { StatementScene } from "./StatementScene";
import { WorldBackdrop, WorldDefs } from "./WorldArt";

type NavId = (typeof NAV)[number]["id"];

/** Placeholder copy for the scenes that arrive in later milestones. */
const COPY: Record<NavId, SceneCopy> = {
  work: {
    n: 1,
    a: "Projects.",
    b: "Every piece has a story.",
    text: "The chessboard of projects is being set up. Until then, every game is in the quick view.",
    href: "/quick#q-work",
    m: 3,
  },
  "how-i-work": {
    n: 2,
    a: "How I work.",
    b: "One real project, five phases.",
    text: "Listen, think, design and code, ship, measure. The monitor on the desk will show it step by step.",
    href: "/quick#q-statement-title",
    m: 3,
  },
  about: {
    n: 3,
    a: "About.",
    b: "Chapters of a story.",
    text: "A bookshelf of chapters, with the engraving in the first one.",
    href: "/quick#q-about",
    m: 4,
  },
  skills: {
    n: 4,
    a: "Skills.",
    b: "Languages I speak.",
    text: "Flashcards rated like spoken languages, from A1 to C2.",
    href: "/quick#q-skills",
    m: 5,
  },
  contact: {
    n: 5,
    a: "Your move.",
    b: "Let’s make something.",
    text: "An envelope, a sitting cat and a short form. For now, email works best.",
    href: "/quick#q-contact",
    m: 8,
  },
};

const ORDER: NavId[] = ["work", "how-i-work", "about", "skills", "contact"];

/**
 * The room (DESIGN.md §4.4): one world, seven scenes in page order.
 *
 *  .room
 *    WorldDefs        the art, drawn once (hidden sprite)
 *    HeroCopy         section #top (h1)
 *    .room__track     camera: a sticky full-screen stage behind every section,
 *                     holding the world (backdrop + hero frame); its transform is
 *                     the camera. Stack / reduced: just the hero vignette.
 *    StatementScene   section #statement
 *    Scene × 5        #work … #contact (placeholders; vignettes in stack mode)
 *    RoomMotion       the scroll brain (client)
 *
 * The DOM order is the reading order in every mode.
 */
export function Room({ site }: { site: Site }) {
  return (
    <div className="room" data-pose="sleeping">
      <WorldDefs />
      <HeroCopy headline={site.headline} subline={site.subline} />
      <div className="room__track">
        <div className="room__stage">
          <div className="room__world">
            <WorldBackdrop />
            <HeroFrame />
          </div>
        </div>
      </div>
      <StatementScene parts={site.statement} />
      {ORDER.map((id) => (
        <Scene key={id} id={id} copy={COPY[id]} />
      ))}
      <RoomMotion />
    </div>
  );
}
