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

/**
 * Everyday words for each level, for /quick (readers who do not know the CEFR
 * scale). The one place this mapping lives.
 */
export const PLAIN_LEVEL_WORDS: Record<Level, string> = {
  A1: "Beginner",
  A2: "Learning",
  B1: "Comfortable",
  B2: "Confident",
  C1: "Advanced",
  C2: "Very advanced",
  Native: "Expert (use it every day)",
};
