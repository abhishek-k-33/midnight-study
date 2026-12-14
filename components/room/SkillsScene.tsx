import Link from "next/link";
import type { CSSProperties } from "react";
import { PlaceholderTag } from "@/components/content/PlaceholderTag";
import { PIECE_INFO } from "@/lib/chess";
import { projectsUsingSkill, resultText, type Project } from "@/lib/content";
import { SKILL_GROUPS, type Skill } from "@/lib/content/schemas";
import { CAMERA_QUERY } from "@/lib/motion/modes";
import { buildDecks, type ProofProject } from "@/lib/room/cork";
import { sceneDef } from "@/lib/room/world";
import { Flashcards } from "./Flashcards";

const proofProject = (p: Project): ProofProject => ({
  slug: p.meta.slug,
  title: p.meta.title,
  piece: p.meta.piece,
  caseStudy: p.meta.caseStudy,
  meta: `${PIECE_INFO[p.meta.piece].name} · ${p.meta.caseStudy ? resultText(p) : "case study soon"}`,
});

/**
 * Without JS the cards cannot turn: every card shows its front with its proof
 * under it, the decks are the stack grid (one card to a row on phones, four
 * across from 64rem), the lede says "Each card lists…" (L5), and at camera
 * sizes the scene is a normal panel instead of a held shot on the drawn cork.
 */
const NO_JS = `
.skills__how-js { display: none; }
.skills__how-nojs { display: inline; }
.cork .fcard { height: auto; }
.cork .fcard__flip, .cork .fcard__again, .cork .fcard__tab, .cork__threads, .cork__tokens { display: none; }
.cork .fcard__lift, .cork .fcard__inner { position: relative; inset: auto; display: block; height: auto; transform: none; }
.cork .fcard__face { position: relative; inset: auto; transform: none; opacity: 1; visibility: visible; backface-visibility: visible; }
.cork .fcard__body { opacity: 1; }
.cork .fcard__front { border-radius: 6px 6px 0 0; border-bottom-style: dashed; }
.cork .fcard__back { margin-top: -2px; border-radius: 0 0 6px 6px; }
@media ${CAMERA_QUERY} {
  .scene--skills { height: auto; }
  .scene--skills .scene__hold.skills { position: relative; height: auto; display: grid; gap: 32px; padding: 96px var(--margin) 64px; }
  .scene--skills .scene__hold.skills::before { display: none; }
  .scene--skills .skills__intro { margin: 0; }
  .scene--skills .cork { position: relative; left: auto; top: auto; --cu: 1px; }
  .scene--skills .cork__board { width: auto; height: auto; display: grid; padding: 32px; border-radius: 14px; background-color: var(--color-cork); translate: none; opacity: 1; }
  .scene--skills .deck { position: static; width: auto; height: auto; }
  .scene--skills .deck__label { position: static; height: 30px; margin: 0 0 14px; padding-inline: 12px; font-size: 14px; }
  .scene--skills .deck__cards { position: static; display: grid; width: auto; height: auto; }
  .scene--skills .fcard { position: relative; inset: auto; width: auto; translate: none; rotate: none; z-index: auto; }
  .scene--skills .cork__sticky, .scene--skills .cork__pencil { position: relative; left: auto; top: auto; translate: none; }
}`;

/**
 * Skills (DESIGN.md §5.7, §4.4): "Languages I speak". Twenty skills as CEFR
 * flashcards on the cork board, one deck per group; the back of a card is its
 * proof, the projects whose stack names it (lib/content projectsUsingSkill).
 *
 *  camera   the text panel on the left; the board of decks (HTML) is seated on
 *           the drawn cork above the hero wall (RoomMotion, CORK_SEAT).
 *  stack    the panel, then a CSS cork board with every card in a grid.
 *  reduced  the same, cards crossfade instead of turning.
 * DOM order = reading order: intro, then the decks in group order.
 */
export function SkillsScene({ skills, projects }: { skills: Skill[]; projects: Project[] }) {
  const def = sceneDef("skills");
  const decks = buildDecks(skills, SKILL_GROUPS, (s) => projectsUsingSkill(s, projects).map(proofProject));
  const tokens = projects.map(proofProject);
  const unsure = skills.some((s) => s.placeholder);
  const count = decks.reduce((n, d) => n + d.cards.length, 0);

  return (
    <section
      id="skills"
      data-scene="skills"
      data-side={def.side}
      tabIndex={-1}
      aria-labelledby="skills-title"
      className="scene scene--skills outline-none"
      style={{ "--len": def.len } as CSSProperties}
    >
      <div className="scene__hold skills">
        <div className="scene__panel skills__intro">
          <div className="scene__text">
            <p className="label mb-5 flex items-center gap-3 text-mist-400" aria-hidden="true">
              <span className="text-amber-400">04</span>
              <span className="h-px w-10 bg-night-600" />
            </p>
            <h2 id="skills-title" className="scene__title font-display">
              <span className="tt-a text-cream-100">Skills.</span>{" "}
              <span className="tt-b tt-b--indent text-mist-400">Languages I speak.</span>
            </h2>
            <p className="skills__lede text-mist-300">
              {count} skills, rated like spoken languages from A1 to C2.{" "}
              <span className="skills__how-js">Turn a card over to see the projects that prove it.</span>
              {/* no JS: nothing turns (SkillsScene NO_JS shows this one instead) */}
              <span className="skills__how-nojs">Each card lists the projects that prove it.</span>
            </p>
            <div className="skills__meta">
              <Link href="/quick#q-skills" className="link-night text-small">
                All skills as a list
                <span className="sr-only"> (quick view)</span>
              </Link>
              {unsure && <PlaceholderTag>Levels to confirm</PlaceholderTag>}
            </div>
          </div>
        </div>

        <Flashcards decks={decks} tokens={tokens} />
      </div>

      <noscript>
        <style>{NO_JS}</style>
      </noscript>
    </section>
  );
}
