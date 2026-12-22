import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Reading } from "@/lib/content/schemas";
import { loadReading } from "./reading-source";

export const READING_CACHE_TAG = "live:reading";

/**
 * Cached "Currently reading" book for the About shelf (/study) and the plain page (/).
 *
 * `"use cache"` keeps it in the static shell (PPR): filled at build time,
 * refreshed in the background, so no visitor waits on the database. The admin
 * save should call `updateTag(READING_CACHE_TAG)` (or revalidateTag) so a new
 * book shows up at once.
 * Lifetimes (none below the 5-minute prerender threshold, so all stay in the shell):
 *   - a DB row, no row, or no DB configured → "hours" (revalidate 1 h, expire 1 day);
 *   - DB error or a bad row → "minutes" (revalidate 1 min, expire 1 h) so a recovery shows soon.
 * Docs: node_modules/next/dist/docs/app/api-reference/directives/use-cache.md,
 * .../functions/cacheLife.md ("Preset cache profiles", "Prerendering behavior"),
 * .../functions/cacheTag.md.
 *
 * Plain JSON result; never throws (a failure returns content/reading.ts, which
 * visitors then see, so it must hold real data, never a placeholder).
 */
export async function getReading(): Promise<Reading | null> {
  "use cache";
  cacheTag(READING_CACHE_TAG);
  const r = await loadReading();
  // Two calls, not a ternary: cacheLife's typed overloads take each profile
  // name as its own literal type (same as lib/live/chess.ts).
  if (r.source === "fallback" && (r.why === "error" || r.why === "invalid")) cacheLife("minutes");
  else cacheLife("hours");
  return r.reading;
}
