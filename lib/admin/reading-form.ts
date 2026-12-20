import { readingSchema } from "@/lib/content/schemas";

/**
 * The "Currently reading" admin form (design/m7/ADMIN.md §7 "Reading
 * validation"). Pure: no Next, no server-only, so the client form can share
 * the field names and limits.
 *
 * Validation is `readingSchema` itself, so lengths count UTF-16 units (JS
 * `.length`) exactly as lib/db/reading-source.ts reads the row back: whatever
 * the form saves always shows on the site. `pages` maps to `total_pages`.
 */

export const READING_FIELDS = ["title", "author", "page", "pages", "note"] as const;
export type ReadingField = (typeof READING_FIELDS)[number];

export const READING_LIMITS = {
  title: 80,
  author: 60,
  note: 240,
  /** reading.total_pages check in the migration (1–20000). */
  pages: 20000,
} as const;

export type ReadingValues = Record<ReadingField, string>;
export type ReadingErrors = Partial<Record<ReadingField, string>>;
/** Row columns, ready for PATCH / INSERT. */
export type ReadingRow = { title: string; author: string; page: number; total_pages: number; note: string };

export type ReadingParse = { ok: true; data: ReadingRow; values: ReadingValues } | { ok: false; errors: ReadingErrors; values: ReadingValues };

const LABEL: Record<ReadingField, string> = {
  title: "Title",
  author: "Author",
  page: "Page",
  pages: "Pages",
  note: "Note",
};

/** Trimmed string values as typed (echoed back to the form on an error). */
export function readReadingValues(fd: FormData): ReadingValues {
  const get = (f: ReadingField) => {
    const v = fd.get(f);
    return typeof v === "string" ? v.trim() : "";
  };
  return { title: get("title"), author: get("author"), page: get("page"), pages: get("pages"), note: get("note") };
}

function wholeNumber(raw: string): number | null {
  if (!/^\d{1,9}$/.test(raw)) return null;
  return Number(raw);
}

export function parseReadingForm(fd: FormData): ReadingParse {
  const values = readReadingValues(fd);
  const errors: ReadingErrors = {};

  for (const f of ["title", "author", "note"] as const) {
    if (!values[f]) errors[f] = `${LABEL[f]} is required`;
    else if (values[f].length > READING_LIMITS[f]) errors[f] = `${LABEL[f]}: at most ${READING_LIMITS[f]} characters`;
  }
  const page = wholeNumber(values.page);
  const pages = wholeNumber(values.pages);
  if (!values.page) errors.page = "Page is required";
  else if (page === null) errors.page = "Page must be a whole number (0 or more)";
  if (!values.pages) errors.pages = "Pages is required";
  else if (pages === null || pages < 1) errors.pages = "Pages must be a whole number (1 or more)";
  else if (pages > READING_LIMITS.pages) errors.pages = `Pages: at most ${READING_LIMITS.pages}`;
  if (!errors.page && !errors.pages && page !== null && pages !== null && page > pages) {
    errors.page = "Page can't be past the last page";
  }
  if (Object.keys(errors).length > 0) return { ok: false, errors, values };

  // The site's own rule, last: anything it would reject is never saved.
  const parsed = readingSchema.safeParse({
    title: values.title,
    author: values.author,
    page,
    pages,
    note: values.note,
    placeholder: false,
  });
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const f = issue.path[0];
      if (typeof f === "string" && (READING_FIELDS as readonly string[]).includes(f)) {
        errors[f as ReadingField] ??= `${LABEL[f as ReadingField]} is not valid`;
      }
    }
    if (Object.keys(errors).length === 0) errors.title = "Check the fields";
    return { ok: false, errors, values };
  }
  const r = parsed.data;
  return { ok: true, data: { title: r.title, author: r.author, page: r.page, total_pages: r.pages, note: r.note }, values };
}
