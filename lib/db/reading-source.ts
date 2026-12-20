import "server-only";
import { z } from "zod";
import { reading as contentReading } from "@/content/reading";
import { readingSchema, type Reading } from "@/lib/content/schemas";
import { dbConfigured, dbSelect, type DbDeps } from "./rest";

/**
 * The "Currently reading" book: the single `public.reading` row (id = 1) when
 * the database is set up and has one, else content/reading.ts, so the page
 * looks exactly as before when there is no database.
 * The fallback is shown to real visitors whenever the DB is missing, empty or
 * down, so content/reading.ts must hold real data (a real book), never a
 * placeholder.
 *
 * Pure (no Next cache APIs) so Vitest can drive it; the cached accessor is
 * `getReading` in ./reading.
 */

/** Explicit columns, never `*`. `isbn` is not read until the cover lands. */
export const READING_COLUMNS = ["title", "author", "page", "total_pages", "note"] as const;

/**
 * DB row → the site's Reading shape. Limits are enforced by `readingSchema`.
 *
 * Length rule: zod's `.max()` counts UTF-16 code units (JS `.length`); the
 * migration's `char_length()` counts code points. An emoji is 2 units but
 * 1 code point, so a note of 240 code points can be up to 480 units: the DB
 * accepts it, this check rejects it, and the site falls back. The admin form
 * (later) must validate with `readingSchema` (UTF-16 units) before saving,
 * so whatever it writes always passes here.
 */
const rowSchema = z.object({
  title: z.string(),
  author: z.string(),
  page: z.number(),
  total_pages: z.number(),
  note: z.string(),
});

export type ReadingSource =
  | { source: "db"; reading: Reading }
  | { source: "fallback"; reading: Reading | null; why: "config" | "empty" | "error" | "invalid" };

/** content/reading.ts, validated (null if it is ever invalid: the build check reports that). */
export function fallbackReading(input: unknown = contentReading): Reading | null {
  const parsed = readingSchema.safeParse(input);
  return parsed.success ? parsed.data : null;
}

export async function loadReading(
  deps: DbDeps & { fallback?: Reading | null; log?: (m: string) => void } = {},
): Promise<ReadingSource> {
  const fallback = deps.fallback !== undefined ? deps.fallback : fallbackReading();
  const log = deps.log ?? ((m) => console.warn(m));

  if (!dbConfigured(deps.env)) return { source: "fallback", reading: fallback, why: "config" };

  const r = await dbSelect("reading", { columns: READING_COLUMNS, eq: { id: 1 }, limit: 1 }, deps);
  if (!r.ok) {
    log(`[db] reading: ${r.kind}${r.status ? ` ${r.status}` : ""}, using content/reading.ts`);
    return { source: "fallback", reading: fallback, why: "error" };
  }
  if (r.data.length === 0) return { source: "fallback", reading: fallback, why: "empty" };

  const row = rowSchema.safeParse(r.data[0]);
  const parsed = row.success
    ? readingSchema.safeParse({
        title: row.data.title,
        author: row.data.author,
        page: row.data.page,
        pages: row.data.total_pages,
        note: row.data.note,
        placeholder: false,
      })
    : null;
  if (!parsed?.success) {
    log("[db] reading: row failed validation, using content/reading.ts");
    return { source: "fallback", reading: fallback, why: "invalid" };
  }
  return { source: "db", reading: parsed.data };
}
