import type { ReadingInput } from "@/lib/content/schemas";

/**
 * The glowing "Currently reading" book on the About shelf (DESIGN.md §5.10).
 * PLACEHOLDER: made-up title and numbers. Milestone 7 replaces this with the
 * live reading log (Supabase), keeping this file as the fallback.
 */
export const reading = {
  title: "The book I’m reading",
  author: "Its author",
  page: 214,
  pages: 380,
  note: "A line or two on what I think so far goes here.",
  placeholder: true,
} satisfies ReadingInput;
