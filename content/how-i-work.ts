/**
 * How I work (DESIGN.md §5.5, §5.6, §5.14): five steps of one real project, the
 * Queen (the visual regression testing tool), shown on the desk monitor.
 *
 * PLACEHOLDER COPY: real project, wording to be replaced by Abhishek. The notes,
 * results and principles are examples written to match the Queen's case study
 * (content/projects/visual-regression-testing.mdx); keep the two in step.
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
    title: "Every first idea goes on a note",
    text: "A button moved four pixels after an update and nobody noticed until users did. Before any code, I wrote down every idea for catching that, good or bad.",
  },
  {
    id: "think",
    word: "Think",
    phase: "Opening",
    title: "Cross out the clever ones",
    text: "Pixel-perfect diffs sounded strict but would fail on every machine. A browser extension was fun but nobody asked for it. Both got a pencil line.",
  },
  {
    id: "design",
    word: "Design & Code",
    phase: "Middlegame",
    title: "From wireframe to working screen",
    text: "A rough wireframe first, then the real review dashboard built over it: before and after, the change painted on top, and one button to approve.",
  },
  {
    id: "ship",
    word: "Ship",
    phase: "Endgame",
    title: "One command ships everything",
    text: "One release workflow publishes the npm package, the Docker image and the GitHub release together, so a version is never half shipped.",
  },
  {
    id: "measure",
    word: "Measure",
    phase: "Analysis",
    title: "Check the notes against the numbers",
    text: "Each idea that survived gets a number. If the number is weak, the idea goes back on the desk for the next round.",
  },
] as const satisfies readonly HowStep[];

export const howNotes = [
  { id: "catch", text: "Catch visual bugs before review", result: "4 ways to run it" },
  { id: "pixel", text: "Pixel-perfect or nothing", dropped: true },
  { id: "install", text: "Install with one command", result: "1 command" },
  { id: "extension", text: "A browser extension too?", dropped: true },
  { id: "release", text: "Ship it like a real package", result: "3 releases" },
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
