import type { ReadingInput } from "@/lib/content/schemas";

/**
 * The glowing "Currently reading" book on the About shelf (DESIGN.md §5.10).
 * Real book (2026-12-20). Milestone 7 reads the live reading log from the
 * database; this file stays as the fallback when there is none.
 */
export const reading = {
  title: "The 48 Laws of Power",
  author: "Robert Greene",
  page: 1,
  pages: 193,
  note: "A punch of reality.",
  placeholder: false,
} satisfies ReadingInput;
