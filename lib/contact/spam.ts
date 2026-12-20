/**
 * Cheap spam checks for the contact form (design/m8/ARCHITECTURE.md).
 *
 * - Honeypot: a hidden field people never see or reach. Its name means
 *   nothing to autofill (not "website"), so only a bot fills it. Filled → the
 *   message is dropped quietly (the bot is told "sent").
 * - Time to fill: from opening the form to sending it, measured in the
 *   browser. Under 3 s is suspicious, but a person with autofill can be that
 *   fast, so timing alone never drops a message: it is delivered with a
 *   "[maybe spam]" subject (step 7: stored with status "spam"). No JS → no
 *   timer → fine.
 * The real limit on abuse is the host's rate-limit rule (see rate-limit.ts).
 */
export const MIN_FILL_MS = 3000;
/** The honeypot field's name (form and server). */
export const HONEYPOT = "hp_x91";
/** Subject prefix for a message that came in suspiciously fast. */
export const MAYBE_SPAM = "[maybe spam] ";

export type SpamVerdict = "ok" | "honeypot" | "too-fast";

export function spamCheck({ honeypot, elapsed }: { honeypot: unknown; elapsed: unknown }): SpamVerdict {
  if (typeof honeypot === "string" && honeypot.trim() !== "") return "honeypot";
  if (typeof elapsed !== "string" || elapsed.trim() === "") return "ok";
  const ms = Number(elapsed);
  if (!Number.isFinite(ms) || ms < 0) return "ok";
  return ms < MIN_FILL_MS ? "too-fast" : "ok";
}
