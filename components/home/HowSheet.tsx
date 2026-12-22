import { howNotes, howPrinciples, howSteps, type HowNote } from "@/content/how-i-work";
import { SectionHead } from "./SectionHead";

const notes: readonly HowNote[] = howNotes;

/** 02: one sheet of cream paper, five steps on a dashed line and four rules (SPEC §4.5, §4.6). */
export function HowSheet() {
  return (
    <section id="q-how-i-work" tabIndex={-1} aria-labelledby="q-how-i-work-title" className="frame">
      <div className="home-sheet">
        <SectionHead
          n={2}
          kicker="Process"
          id="q-how-i-work-title"
          title="How I work."
          sub="One real project, five steps."
        >
          How I built Visual CI: a tool that checks whether a website still looks right after every change.
        </SectionHead>
        <ol className="home-steps">
          {howSteps.map((s, i) => (
            <li key={s.id} className="home-step">
              <span className="home-step__dot" aria-hidden="true" />
              <p className="home-step__n">Step {i + 1}</p>
              <h3 className="home-step__word">{s.plainWord}</h3>
              <p className="home-step__text">{s.plainText}</p>
              {s.id === "listen" && <Stickies />}
              {s.id === "measure" && <Results />}
            </li>
          ))}
        </ol>
        <div className="home-rules">
          <h3 id="q-rules-title" className="home-rules__title">
            Four rules I keep on my desk:
          </h3>
          <ul className="home-rules__list" aria-labelledby="q-rules-title">
            {howPrinciples.map((r) => (
              <li key={r.title}>
                <h4 className="home-rules__name">{r.title}</h4>
                <p className="home-rules__text">{r.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** The first three ideas, one of them already crossed out. */
function Stickies() {
  return (
    <ul className="home-stickies" aria-label="First ideas">
      {notes.slice(0, 3).map((n) => (
        <li key={n.id} data-dropped={n.dropped ? "" : undefined}>
          {n.dropped && <span className="sr-only">Dropped: </span>}
          {n.text}
        </li>
      ))}
    </ul>
  );
}

function Results() {
  return (
    <ul className="home-results" aria-label="Results">
      {notes.flatMap((n) =>
        n.plain ? (
          <li key={n.id}>
            {n.plain.label}: <strong>{n.plain.value}</strong>
          </li>
        ) : (
          []
        ),
      )}
    </ul>
  );
}
