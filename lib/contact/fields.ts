/**
 * The contact form's fields, limits, messages and value cleaning, without zod
 * (design/m8/ARCHITECTURE.md). The form imports this on page load; the zod
 * check (schema.ts) is fetched only when the visitor opens the form, so zod
 * stays out of the first-load JavaScript of `/` and `/quick`.
 */
export type Field = "name" | "email" | "message";
export const FIELDS: readonly Field[] = ["name", "email", "message"];
export type FieldErrors = Partial<Record<Field, string>>;
/** What the visitor typed, echoed back (cut to LIMITS) so a reset form keeps it. */
export type ContactValues = Record<Field, string>;

export type ContactState =
  | { status: "idle"; n: number }
  | { status: "invalid"; errors: FieldErrors; values: ContactValues; n: number }
  /** spam also gets this (no `dev`): bots get no signal */
  | { status: "sent"; dev?: true; n: number }
  | { status: "error"; reason: "limited" | "unconfigured" | "failed"; values: ContactValues; n: number };

/** n = how many times the form was submitted: a new value each time, for focus effects. */
export const INITIAL_STATE: ContactState = { status: "idle", n: 0 };

export const LIMITS = { name: [1, 80], email: 254, message: [10, 4000] } as const;

export const MESSAGES = {
  name: "Please tell me your name.",
  nameLong: `Keep your name under ${LIMITS.name[1]} characters.`,
  email: "That email doesn't look right. Check for a typo?",
  message: `A few more words, please (at least ${LIMITS.message[0]} characters).`,
  messageLong: "Keep it under 4,000 characters.",
} as const;

export interface ContactMessage {
  name: string;
  email: string;
  message: string;
  /** sent suspiciously fast (spam.ts): delivered with a "[maybe spam]" subject */
  maybeSpam?: true;
}

/**
 * Name: one line, no control characters (it goes into the email subject), and
 * no invisible format characters (\p{Cf}: right-to-left overrides, zero-width
 * spaces), which could make the subject read as something else.
 */
const cleanName = (s: string) =>
  s
    .replace(/\p{Cf}+/gu, "")
    .replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
/** Message: keep line breaks and tabs, drop other control characters. */
const cleanMessage = (s: string) =>
  s
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .trim();

const text = (v: unknown) => (typeof v === "string" ? v : "");
const get = (src: FormData | Record<string, unknown>, k: string) =>
  text(src instanceof FormData ? src.get(k) : src[k]);

/** The cleaned field values of a submission (FormData or a plain object). */
export function readValues(src: FormData | Record<string, unknown>): ContactValues {
  return {
    name: cleanName(get(src, "name")),
    email: get(src, "email").trim(),
    message: cleanMessage(get(src, "message")),
  };
}

/** Echoed values: cut to the limits (they go back into the page). */
export function echo(v: ContactValues): ContactValues {
  return {
    name: v.name.slice(0, LIMITS.name[1]),
    email: v.email.slice(0, LIMITS.email),
    message: v.message.slice(0, LIMITS.message[1]),
  };
}
