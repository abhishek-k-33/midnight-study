/**
 * How I work (DESIGN.md §5.5, §5.6, §5.14): five steps of one real project, the
 * Queen (Visual CI, a visual regression testing tool), shown on the desk monitor.
 *
 * /quick shows the `plain*` fields instead (everyday words, no chess phases); the
 * plain lines are drafts for Abhishek to confirm too.
 *
 * PLACEHOLDER COPY: real project, drafted wording for Abhishek to check. The kept
 * notes and their results are facts from his résumé; the crossed-out notes and the
 * principles are drafted examples. Keep this in step with the Queen's case study
 * (content/projects/visual-ci.mdx).
 *
 * Rules (checked in lib/room/steps.test.ts):
 *  - exactly 5 steps, in this order: Listen, Think, Design & Code, Ship, Measure
 *  - every note has a unique id; "dropped" notes are crossed out in Think
 *  - only kept notes get a result (shown in Measure), and every kept note has one
 */

export interface HowStep {
  /** short id, also used in element ids (`hiw-tab-<id>`) */
  id: string;
  /** the plain word on the stepper pill */
  word: string;
  /** the chess phase, in italics after the word (§5.14) */
  phase: string;
  /** what happens in this step, as a short headline */
  title: string;
  /** one or two plain sentences */
  text: string;
  /**
   * /quick only, for readers who are not technical (no chess phase there).
   * `plainWord` replaces `word`; `plainTitle` / `plainText` replace `title` / `text`
   * when set. The room's monitor keeps `word`, `title` and `text`.
   */
  plainWord: string;
  plainTitle?: string;
  plainText?: string;
}

export interface HowNote {
  id: string;
  /** a first idea, as written on the sticky note (short: it is handwriting) */
  text: string;
  /** crossed out in the Think step */
  dropped?: boolean;
  /** the measured result for a kept idea (Measure step), e.g. "1 command" */
  result?: string;
}

export interface HowPrinciple {
  title: string;
  text: string;
  /** which tiny line drawing goes top-right on the card */
  icon: "ear" | "pencil" | "window" | "ruler";
}

export const howSteps = [
  {
    id: "listen",
    word: "Listen",
    phase: "Preparation",
    plainWord: "Listen",
    title: "Every first idea goes on a note",
    plainText:
      "Automatic tests can check what code does, but not what a page looks like. Before writing any code, I wrote down every idea for catching broken pages, good or bad.",
    text: "Unit tests check what code does, not what a page looks like. Before any code, I wrote down every idea for catching broken layouts, good or bad.",
  },
  {
    id: "think",
    word: "Think",
    phase: "Opening",
    plainWord: "Think",
    title: "Cross out the weak ones",
    plainText:
      "Checking screenshots by eye takes too long, and testing only one screen size misses most problems. Both ideas got crossed out.",
    text: "Checking screenshots by eye does not scale, and one screen size misses most breaks. Both got a pencil line.",
  },
  {
    id: "design",
    word: "Design & Code",
    phase: "Middlegame",
    plainWord: "Design & build",
    title: "From wireframe to working screen",
    plainTitle: "From rough sketch to working screen",
    plainText:
      "A rough sketch first, then the real review screen built from it: the page before and after, a slider to compare the two, and a panel that says what changed.",
    text: "A rough wireframe first, then the real review dashboard built over it: before and after, a comparison slider, and a panel that says what changed.",
  },
  {
    id: "ship",
    word: "Ship",
    phase: "Endgame",
    plainWord: "Launch",
    title: "Ship it three ways",
    plainTitle: "Launch it three ways",
    plainText:
      "Visual CI comes in three ready-made forms, so any team can add it the way that suits them, including an automatic check on GitHub that leaves a comment when a page looks different.",
    text: "Visual CI is released as an npm package, a Docker image and a GitHub Action that comments on pull requests.",
  },
  {
    id: "measure",
    word: "Measure",
    phase: "Analysis",
    plainWord: "Measure",
    title: "Check the notes against the numbers",
    text: "Each idea that survived gets a number. If the number is weak, the idea goes back on the desk for the next round.",
  },
] as const satisfies readonly HowStep[];

export const howNotes = [
  { id: "sizes", text: "Check every screen size", result: "every size" },
  { id: "eyeball", text: "Just eyeball the screenshots", dropped: true },
  { id: "install", text: "Easy to add to any project", result: "3 ways in" },
  { id: "desktop", text: "Only test the desktop size", dropped: true },
  { id: "tests", text: "Test it like real software", result: "1,100+ tests" },
] as const satisfies readonly HowNote[];

export const howPrinciples = [
  {
    title: "Ask before you build",
    text: "I start with questions and a short list of what “working” means to you.",
    icon: "ear",
  },
  {
    title: "Cut early",
    text: "Good ideas survive a pencil line. Fewer features, each one done properly.",
    icon: "pencil",
  },
  {
    title: "Design with real code",
    text: "Sketch on paper, then design in the browser, so nothing gets lost in a handoff.",
    icon: "window",
  },
  {
    title: "Numbers, then opinions",
    text: "Every launch gets a before and an after. The numbers decide what comes next.",
    icon: "ruler",
  },
] as const satisfies readonly HowPrinciple[];
