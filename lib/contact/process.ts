import "server-only";
import type { ContactMode } from "./config";
import type { ContactDeliverer } from "./deliver";
import type { RateLimiter } from "./rate-limit";
import { echo, parseContact, readValues, type ContactMessage, type ContactState } from "./schema";
import { HONEYPOT, spamCheck } from "./spam";

/**
 * Step 7's seam (design/m8/ARCHITECTURE.md): a database that keeps every
 * message (lib/db/contact-store.ts). The visitor sees "sent" only when the
 * email actually went out; a saved message whose email failed is marked
 * "failed" and the visitor gets the usual error with the direct-email
 * fallback.
 */
export interface ContactStore {
  record(msg: ContactMessage, status: "received" | "spam"): Promise<{ id: string }>;
  markDelivered(id: string, outcome: { ok: true; emailId: string } | { ok: false; kind: string }): Promise<void>;
}

export interface ContactDeps {
  limiter: RateLimiter;
  /** null when there is nothing to send with (unconfigured) */
  deliverer: ContactDeliverer | null;
  store?: ContactStore;
  mode: ContactMode;
  log?: Pick<Console, "warn" | "error">;
}

/**
 * The contact pipeline: parse → spam check → rate limit → store (step 7) →
 * deliver → result. Never throws for an expected failure; the state it
 * returns is what the form shows.
 */
export async function processContact(
  fd: FormData,
  ctx: { ip: string; n: number },
  deps: ContactDeps,
): Promise<ContactState> {
  const { n } = ctx;
  const log = deps.log ?? console;

  // 1. parse
  const parsed = parseContact(fd);
  if (!parsed.ok) return { status: "invalid", errors: parsed.errors, values: parsed.values, n };
  const msg = parsed.data;

  // 2. spam. Only the honeypot drops a message (a quiet "sent", no signal for
  // bots). A fast fill can be a person with autofill + paste, so it is still
  // delivered, flagged "[maybe spam] " in the subject (stored as "spam").
  // Honeypot hits are not stored either: they would skip the rate limit.
  const spam = spamCheck({ honeypot: fd.get(HONEYPOT), elapsed: fd.get("elapsed") });
  if (spam === "honeypot") {
    log.warn("[contact] spam", spam);
    return { status: "sent", n };
  }
  if (spam === "too-fast") {
    log.warn("[contact] filled very fast; delivering flagged as maybe spam");
    msg.maybeSpam = true;
  }

  // 3. rate limit
  const values = echo(readValues(fd));
  const gate = await deps.limiter.hit(ctx.ip);
  if (!gate.ok) return { status: "error", reason: "limited", values, n };

  // 4. store (step 7). Skipped when the limiter just saw the database time
  // out or drop the connection: two more 3 s waits would only slow the reply.
  // Without a deliverer a fast fill is saved as "received": it is not emailed,
  // so the 30-day spam purge must not be able to delete it.
  const deliverer = deps.mode === "unconfigured" ? null : deps.deliverer;
  const store = gate.dbDown ? undefined : deps.store;
  let stored: string | undefined;
  if (store) {
    try {
      stored = (await store.record(msg, msg.maybeSpam && deliverer ? "spam" : "received")).id;
    } catch (e) {
      log.error("[contact] could not store the message:", (e as Error)?.message ?? e);
    }
  }
  const mark = async (outcome: Parameters<ContactStore["markDelivered"]>[1]) => {
    if (!stored) return;
    try {
      await store!.markDelivered(stored, outcome);
    } catch (e) {
      log.error("[contact] could not mark the message delivered:", (e as Error)?.message ?? e);
    }
  };

  // 5. deliver. "sent" only when the email went out (or pretend mode).
  if (!deliverer) {
    log.error("[contact] RESEND_API_KEY missing in production");
    await mark({ ok: false, kind: "unconfigured" });
    return { status: "error", reason: "unconfigured", values, n };
  }
  const out = await deliverer.send(msg);
  await mark(out.ok ? { ok: true, emailId: out.id } : { ok: false, kind: out.kind });
  if (!out.ok) return { status: "error", reason: "failed", values, n };

  // 6. done
  return deps.mode === "pretend" ? { status: "sent", dev: true, n } : { status: "sent", n };
}
