import type { NAV } from "@/components/chrome/nav";
import type { AboutChapter, Project } from "@/lib/content";
import type { Reading, Site } from "@/lib/content/schemas";
import { AboutScene } from "./AboutScene";
import { HeroCopy, HeroFrame } from "./Hero";
import { HowIWorkScene } from "./HowIWorkScene";
import { RoomMotion } from "./RoomMotion";
import { Scene, type SceneCopy } from "./Scene";
import { StatementScene } from "./StatementScene";
import { WorkScene } from "./WorkScene";
import { WorldBackdrop, WorldDefs } from "./WorldArt";

type NavId = (typeof NAV)[number]["id"];

/** Placeholder copy for the scenes that arrive in later milestones. */
const COPY: Record<Exclude<NavId, "work" | "how-i-work" | "about">, SceneCopy> = {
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

const ORDER = ["skills", "contact"] as const;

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
 *    WorkScene        #work: the project chessboard (milestone 3)
 *    HowIWorkScene    #how-i-work: the stepper on the desk monitor (milestone 3b)
 *    AboutScene       #about: the bookshelf, one book per chapter (milestone 4)
 *    Scene × 2        #skills, #contact (placeholders; vignettes in stack mode)
 *    RoomMotion       the scroll brain (client)
 *
 * The DOM order is the reading order in every mode.
 */
export function Room({
  site,
  projects,
  about,
  reading,
}: {
  site: Site;
  projects: Project[];
  about: AboutChapter[];
  reading: Reading | null;
}) {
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
      <WorkScene projects={projects} />
      <HowIWorkScene />
      <AboutScene chapters={about} reading={reading} />
      {ORDER.map((id) => (
        <Scene key={id} id={id} copy={COPY[id]} />
      ))}
      <RoomMotion />
    </div>
  );
}
