/**
 * The contact form's zod check (design/m8/ARCHITECTURE.md). Used by the server
 * action (the real check) and by the form in the browser (checks before
 * sending), which loads this module on demand (ContactForm.tsx) so zod is not
 * in the page's first-load JavaScript. Fields, limits, messages and cleaning
 * live in fields.ts and are re-exported here. Values are cleaned first (trim,
 * control characters); zod only validates.
 */
import * as z from "zod/mini";
import {
  echo,
  FIELDS,
  LIMITS,
  MESSAGES,
  readValues,
  type ContactMessage,
  type ContactValues,
  type Field,
  type FieldErrors,
} from "./fields";

export * from "./fields";

const schema = z.object({
  name: z.string().check(z.minLength(LIMITS.name[0], MESSAGES.name), z.maxLength(LIMITS.name[1], MESSAGES.nameLong)),
  email: z.string().check(z.maxLength(LIMITS.email, MESSAGES.email), z.email(MESSAGES.email)),
  message: z
    .string()
    .check(
      z.minLength(LIMITS.message[0], MESSAGES.message),
      z.maxLength(LIMITS.message[1], MESSAGES.messageLong),
    ),
});

export type ParseResult =
  | { ok: true; data: ContactMessage }
  | { ok: false; errors: FieldErrors; values: ContactValues };

export function parseContact(src: FormData | Record<string, unknown>): ParseResult {
  const values = readValues(src);
  const r = schema.safeParse(values);
  if (r.success) return { ok: true, data: r.data };
  const errors: FieldErrors = {};
  for (const issue of r.error.issues) {
    const k = issue.path[0] as Field;
    if (FIELDS.includes(k) && !errors[k]) errors[k] = issue.message;
  }
  return { ok: false, errors, values: echo(values) };
}
