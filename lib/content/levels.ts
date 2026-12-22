/**
 * CEFR levels (no zod here: client components import this, see lib/room/cork.ts).
 * CEFR only (no JLPT; see brief), plus Native. Ordered weakest → strongest.
 */
export const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2", "Native"] as const;
export type Level = (typeof LEVELS)[number];

export const LEVEL_WORDS: Record<Level, string> = {
  A1: "Beginner",
  A2: "Elementary",
  B1: "Intermediate",
  B2: "Upper intermediate",
  C1: "Fluent",
  C2: "Mastery",
  Native: "Native",
};
