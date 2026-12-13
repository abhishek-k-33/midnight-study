import { Fragment, type CSSProperties } from "react";
import { PlaceholderTag } from "@/components/content/PlaceholderTag";
import { PrincipleCard } from "@/components/content/PrincipleCard";
import { howNotes, howPrinciples, howSteps, type HowNote } from "@/content/how-i-work";
import { CAMERA_QUERY } from "@/lib/motion/modes";
import { STEP_COUNT } from "@/lib/room/steps";
import { MONITOR_SCREEN, sceneDef } from "@/lib/room/world";
import { QueenScreen } from "./QueenScreen";
import { StepTabs } from "./StepTabs";
import { Vignette } from "./WorldArt";

/** The monitor vignette (stack / reduced): bezel, stand and a little wall, world units. */
const MON_CROP = [1510, 746, 310, 238] as const;
/** The screen inside that crop, % (how.css places the HTML screen there). */
const SCREEN_IN_CROP = {
  "--sl": `${((MONITOR_SCREEN.x - MON_CROP[0]) / MON_CROP[2]) * 100}%`,
  "--st": `${((MONITOR_SCREEN.y - MON_CROP[1]) / MON_CROP[3]) * 100}%`,
  "--sw": `${(MONITOR_SCREEN.w / MON_CROP[2]) * 100}%`,
  "--sh": `${(MONITOR_SCREEN.h / MON_CROP[3]) * 100}%`,
} as CSSProperties;

/** Without JS the tabs cannot work (reduced) and the scroll cannot step (camera):
 *  every layout shows the stacked frames. Camera: the hold is not pinned either. */
const NO_JS = `.scene--hiw .hiw__tabs, .scene--hiw .hiw__panels, .scene--hiw .hiw-stage--live, .scene--hiw .hiw__box { display: none !important; }
.scene--hiw .hiw-frames { display: grid !important; }
@media ${CAMERA_QUERY} {
  .scene--hiw { height: auto !important; }
  .scene--hiw .hiw__track { height: auto !important; }
  .scene--hiw .scene__hold.hiw { position: static !important; display: block !important; height: auto !important; padding: 0 !important; }
  .scene--hiw .hiw__head { padding: var(--section-y) var(--margin) var(--sp-7, 48px) !important; }
  .scene--hiw .hiw-frames { max-width: calc(var(--max-page) + 2 * var(--margin)); margin-inline: auto; }
}`;

/** Steps whose frame shows the sticky notes (Listen, Think, Measure). */
const NOTE_STEPS = new Set([0, 1, 4]);
/** A slight tilt per note (§5.5: −3…+3deg). */
const TILT = [-3, 2, 2.5, -2, 1.5];

/**
 * How I work (DESIGN.md §5.14, §5.5, §5.6, §8.3): one real project (the Queen)
 * in five steps on the desk monitor, then four principle cards.
 *
 *  camera   a pinned hold, 5 screens long (.hiw__track): the text panel with the
 *           step's tab panel (left), the HTML screen seated on the drawn monitor
 *           with sticky notes stuck around it (RoomMotion frames the shot on it),
 *           and the stepper pills along the bottom. Scroll moves through the steps.
 *  reduced  the same panel, tabs and monitor (a vignette of the art), static:
 *           a tab swaps the frame at once.
 *  stack    the steps as a column of static frames, each with its own small
 *           monitor (phones, tablets, touch).
 * The cards follow in every mode. DOM order = reading order.
 */
export function HowIWorkScene() {
  const def = sceneDef("how-i-work");

  const head = (
    <>
      <p className="label mb-5 flex items-center gap-3 text-mist-400" aria-hidden="true">
        <span className="text-amber-400">02</span>
        <span className="h-px w-10 bg-night-600" />
      </p>
      <h2 id="how-i-work-title" className="scene__title font-display">
        <span className="tt-a text-cream-100">How I work.</span>{" "}
        <span className="tt-b tt-b--indent text-mist-400">One real project, five phases.</span>
      </h2>
      {/* size and spacing in how.css (they change per layout; no utilities to fight) */}
      <p className="hiw__lede max-w-[44ch] text-mist-300">
        The Queen of my board, Visual CI, a visual regression testing tool, from the first notes to the
        numbers.
      </p>
    </>
  );

  const panels = howSteps.map((s, k) => (
    <Fragment key={s.id}>
      <p className="label hiw__count text-mist-400">
        Step {k + 1} of {howSteps.length} <span aria-hidden="true">·</span> {s.phase}
      </p>
      <h3 className="hiw__step-title font-display text-cream-100">{s.title}</h3>
      <p className="hiw__step-text text-body text-mist-300">{s.text}</p>
      {NOTE_STEPS.has(k) && <NotesForReaders step={k} />}
      {k === howSteps.length - 1 && <PlaceholderTag className="mt-4">Placeholder copy</PlaceholderTag>}
    </Fragment>
  ));

  return (
    <section
      id="how-i-work"
      data-scene="how-i-work"
      data-side={def.side}
      tabIndex={-1}
      aria-labelledby="how-i-work-title"
      className="scene scene--hiw outline-none"
      style={{ "--len": def.len, "--steps": STEP_COUNT } as CSSProperties}
    >
      <div className="hiw__track">
        <div className="scene__hold hiw" data-step="0">
          {/* camera: the night panel behind the head and the step text (RoomMotion measures it) */}
          <div className="scene__panel hiw__box" aria-hidden="true" />
          <StepTabs
            head={head}
            tabs={howSteps.map(({ id, word, phase }) => ({ id, word, phase }))}
            panels={panels}
          />
          <Stage live />
        </div>
      </div>

      {/* without JS: the stacked frames in every layout (see NO_JS) */}
      <noscript>
        <style>{NO_JS}</style>
      </noscript>

      {/* stack: every step as a static frame */}
      <ol className="hiw-frames" aria-label="The five steps">
        {howSteps.map((s, k) => (
          <li key={s.id} className="hiw-frame" data-step={k}>
            <div className="hiw-frame__text">
              <p className="hiw-frame__tag">
                <span className="hiw-frame__n" aria-hidden="true">
                  {k + 1}
                </span>
                <span className="hiw-frame__word">{s.word}</span>
                <span className="sr-only">, </span>
                <span className="hiw-frame__phase">{s.phase}</span>
              </p>
              <h3 className="hiw__step-title font-display text-cream-100">{s.title}</h3>
              <p className="hiw__step-text text-body text-mist-300">{s.text}</p>
            </div>
            <Stage notes={NOTE_STEPS.has(k)} step={k} />
          </li>
        ))}
      </ol>

      <div className="hiw-cards">
        <div className="hiw-cards__head">
          <h3 id="hiw-principles" className="hiw-cards__title font-display text-cream-100">
            Four rules I keep on the desk
          </h3>
          <PlaceholderTag>Placeholder copy</PlaceholderTag>
        </div>
        <ul className="hiw-cards__list" aria-labelledby="hiw-principles">
          {howPrinciples.map((p, i) => (
            <li key={p.title}>
              <PrincipleCard principle={p} tilt={[-1.5, 1, -0.8, 1.5][i]} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/**
 * The monitor with its notes. `live`: the one stage in the hold (camera / reduced),
 * driven by the hold's data-step; decorative, the tab panels carry the words.
 * Otherwise a stack frame's stage: its notes are real text (state fixed per frame).
 */
function Stage({ live = false, notes = true, step }: { live?: boolean; notes?: boolean; step?: number }) {
  return (
    <div className={`hiw-stage${live ? " hiw-stage--live" : ""}`} aria-hidden={live || undefined}>
      <div className="hiw-mon" style={SCREEN_IN_CROP}>
        <Vignette crop={MON_CROP} className="hiw-mon__art" />
        <QueenScreen />
      </div>
      {live && <Threads />}
      {notes && (
        <ul className="hiw-notes" aria-label={live ? undefined : "Sticky notes"}>
          {howNotes.map((n, i) => (
            <Note key={n.id} note={n} i={i} live={live} step={step} />
          ))}
        </ul>
      )}
    </div>
  );
}

function Note({ note, i, live, step = 0 }: { note: HowNote; i: number; live: boolean; step?: number }) {
  // what a reader is told about the note's state (stack frames only)
  const crossed = note.dropped && step >= 1;
  const measured = !!note.result && step >= 4;
  return (
    <li
      className={`snote snote--${i}${note.dropped ? " snote--dropped" : ""}`}
      style={{ "--i": i, "--r": `${TILT[i % TILT.length]}deg` } as CSSProperties}
    >
      <span className="snote__text">
        {note.text}
        {/* the pencil line over the words (the text box, not the note: it strikes, never underlines) */}
        {note.dropped && (
          <svg
            className="snote__strike"
            viewBox="0 0 120 40"
            preserveAspectRatio="none"
            aria-hidden="true"
            focusable="false"
          >
            <path d="M3 12c20 2 38 7 56 12s40 7 58 9" />
          </svg>
        )}
      </span>
      {!live && crossed && <span className="sr-only"> (crossed out)</span>}
      {note.result && (live || measured) && (
        <span className="snote__result">
          {!live && <span className="sr-only">Result: </span>}
          {note.result}
        </span>
      )}
    </li>
  );
}

/** The notes as words, inside a tab panel (screen readers; the stage is decorative). */
function NotesForReaders({ step }: { step: number }) {
  const notes: readonly HowNote[] = howNotes;
  const shown = step === 4 ? notes.filter((n) => n.result) : notes;
  return (
    <ul className="sr-only">
      {shown.map((n) => (
        <li key={n.id}>
          {n.text}
          {step >= 1 && n.dropped ? " (crossed out)" : ""}
          {step === 4 && n.result ? `: ${n.result}` : ""}
        </li>
      ))}
    </ul>
  );
}

/**
 * Measure (camera): one amber thread from each result pill to its number on the
 * screen. Stage %, the screen being the stage's box (the pills sit just outside
 * it, the numbers in the screen's footer). An ink casing under the amber keeps
 * it readable over the cream UI. Routed round the screenshots, not over them.
 */
const THREADS = [
  "M-9 -22C3 8 -4 58 6.4 82",
  // down behind the right notes, along the bezel under the screen, up into the "1"
  "M107 -26C110 30 108 92 96 102C80 106 34 106 22 93",
  "M105 73C88 71 52 70 41 82",
];
function Threads() {
  return (
    <svg
      className="hiw-threads"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      {THREADS.map((d, i) => (
        <g key={d} style={{ "--i": i } as CSSProperties}>
          <path className="hiw-threads__case" d={d} />
          <path className="hiw-threads__line" d={d} />
        </g>
      ))}
    </svg>
  );
}
