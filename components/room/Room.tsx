import type { AboutChapter, Project } from "@/lib/content";
import type { Reading, Site, Skill } from "@/lib/content/schemas";
import { AboutScene } from "./AboutScene";
import { ContactScene } from "./ContactScene";
import { HeroCopy, HeroFrame } from "./Hero";
import { HowIWorkScene } from "./HowIWorkScene";
import { RoomMotion } from "./RoomMotion";
import { SkillsScene } from "./SkillsScene";
import { StatementScene } from "./StatementScene";
import { WorkScene } from "./WorkScene";
import { WorldBackdrop, WorldDefs } from "./WorldArt";

/**
 * The room (DESIGN.md §4.4): one world, seven scenes in page order.
 *
 *  WorldDefs          the art, drawn once (hidden sprite). Beside .room, not in it:
 *                     RoomMotion writes CSS variables on .room while the page
 *                     scrolls, and every element inside is restyled each time.
 *  .room
 *    HeroCopy         section #top (h1)
 *    .room__track     camera: a sticky full-screen stage behind every section,
 *                     holding the world (backdrop + hero frame); its transform is
 *                     the camera. Stack / reduced: just the hero vignette.
 *    StatementScene   section #statement
 *    WorkScene        #work: the project chessboard (milestone 3)
 *    HowIWorkScene    #how-i-work: the stepper on the desk monitor (milestone 3b)
 *    AboutScene       #about: the bookshelf, one book per chapter (milestone 4)
 *    SkillsScene      #skills: flashcards on the cork board (milestone 5)
 *    ContactScene     #contact: the form on letter paper, Mero on the sill (step 8)
 *    RoomMotion       the scroll brain (client)
 *
 * The DOM order is the reading order in every mode.
 */
export function Room({
  site,
  projects,
  about,
  reading,
  skills,
}: {
  site: Site;
  projects: Project[];
  about: AboutChapter[];
  reading: Reading | null;
  skills: Skill[];
}) {
  return (
    <>
      <WorldDefs />
      <div className="room" data-pose="sleeping">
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
        <SkillsScene skills={skills} projects={projects} />
        <ContactScene site={site} />
        {/* Mero's purr when she is petted (PetButton): one polite region for every place */}
        <p id="mero-status" className="sr-only" role="status" />
        <RoomMotion />
      </div>
    </>
  );
}
