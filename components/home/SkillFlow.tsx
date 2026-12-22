import type { Skill } from "@/lib/content";
import { skillRungs } from "@/lib/home/view";
import { SectionHead } from "./SectionHead";

/** 03: every skill in one short flow, strongest first (SPEC §4.7). */
export function SkillFlow({ skills }: { skills: Skill[] }) {
  return (
    <section id="q-skills" tabIndex={-1} aria-labelledby="q-skills-title" className="home-panel">
      <div className="frame home-skills">
        <SectionHead n={3} kicker="Skills" id="q-skills-title" title="Skills." sub="Strongest first.">
          The dots show how well I know each one, from five (every day) to one (learning).
        </SectionHead>
        <ol className="home-flow">
          {skillRungs(skills).map((r) => (
            <li key={r.word} className="home-rung" data-top={r.dots >= 4 ? "" : undefined}>
              <span className="home-rung__name">
                {r.word}
                <span className="home-rung__dots" aria-hidden="true">
                  {[1, 2, 3, 4, 5].map((d) => (
                    <i key={d} className={d <= r.dots ? "is-on" : undefined} />
                  ))}
                </span>
              </span>
              {/* role: Safari drops list semantics from display: contents */}
              <ul role="list" aria-label={r.word}>
                {r.skills.map((s) => (
                  <li key={s.name}>
                    {s.name}
                    {s.plus && <small> + {s.plus}</small>}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
