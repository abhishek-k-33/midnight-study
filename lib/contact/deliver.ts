import "server-only";
import { createHash } from "node:crypto";
import type { ContactConfig } from "./config";
import type { ContactMessage } from "./schema";
import { MAYBE_SPAM } from "./spam";

/**
 * Sending a contact message as an email (design/m8/ARCHITECTURE.md).
 * Resend's REST API with plain fetch (no SDK, no new dependency): one POST,
 * text only, the visitor's address as reply-to so "Reply" writes to them.
 */
export type DeliveryResult =
  | { ok: true; id: string }
  | { ok: false; kind: "rejected" | "quota" | "upstream" | "timeout" };

export interface ContactDeliverer {
  send(msg: ContactMessage): Promise<DeliveryResult>;
}

export const RESEND_URL = "https://api.resend.com/emails";
export const USER_AGENT = "midnight-study-portfolio/1.0";
export const TIMEOUT_MS = 8000;

export const emailText = (m: ContactMessage) =>
  `New message from the portfolio contact form.\n\nName: ${m.name}\nEmail: ${m.email}\n\n${m.message}\n`;

/** One line; "[maybe spam] " in front when the form was filled suspiciously fast. */
export const emailSubject = (m: ContactMessage) =>
  `${m.maybeSpam ? MAYBE_SPAM : ""}Portfolio: ${m.name}`.replace(/[\r\n]+/g, " ");

/** The JSON body sent to Resend: text only, the visitor as reply-to. */
export function emailBody(cfg: Pick<ContactConfig, "to" | "from">, m: ContactMessage) {
  return JSON.stringify({
    from: cfg.from,
    to: [cfg.to],
    reply_to: m.email,
    subject: emailSubject(m),
    text: emailText(m),
  });
}

/**
 * The same email posted twice (a refresh that re-posts, a double submit) is
 * one email for 24h. The key covers the whole body, so a different message,
 * sender or recipient is never mistaken for a repeat.
 */
export const idempotencyKey = (body: string) =>
  "contact-" + createHash("sha256").update(body).digest("hex").slice(0, 32);

type Log = Pick<Console, "error" | "info">;

export function resendDeliverer(
  cfg: Pick<ContactConfig, "apiKey" | "to" | "from">,
  { log = console, timeoutMs = TIMEOUT_MS }: { log?: Log; timeoutMs?: number } = {},
): ContactDeliverer {
  return {
    async send(m) {
      const body = emailBody(cfg, m);
      let res: Response;
      try {
        res = await fetch(RESEND_URL, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${cfg.apiKey}`,
            "Content-Type": "application/json",
            "User-Agent": USER_AGENT,
            "Idempotency-Key": idempotencyKey(body),
          },
          body,
          signal: AbortSignal.timeout(timeoutMs),
          cache: "no-store",
        });
      } catch (e) {
        const name = (e as { name?: string } | null)?.name;
        const kind = name === "TimeoutError" || name === "AbortError" ? "timeout" : "upstream";
        log.error(`[contact] Resend ${kind}:`, (e as Error)?.message ?? e);
        return { ok: false, kind };
      }
      if (res.ok) {
        const body = (await res.json().catch(() => null)) as { id?: unknown } | null;
        return { ok: true, id: typeof body?.id === "string" ? body.id : "unknown" };
      }
      const detail = (await res.json().catch(() => null)) as { message?: unknown; name?: unknown } | null;
      const msg = typeof detail?.message === "string" ? detail.message : "";
      if (res.status === 409) {
        // the same key is still being sent (a double submit): that email is on its way
        if (detail?.name === "concurrent_idempotent_requests") {
          log.info("[contact] Resend: the same email is already being sent (409)");
          return { ok: true, id: "concurrent" };
        }
        // the same key with a different body: should not happen (the key hashes the body)
        log.error("[contact] Resend idempotency conflict (409):", msg);
        return { ok: false, kind: "rejected" };
      }
      if (res.status === 429) {
        log.error("[contact] Resend quota or rate limit (429):", msg);
        return { ok: false, kind: "quota" };
      }
      if (res.status >= 400 && res.status < 500) {
        const hint =
          res.status === 403
            ? " (403: the test sender onboarding@resend.dev only sends to the Resend account's own email; check CONTACT_TO_EMAIL)"
            : "";
        log.error(`[contact] Resend rejected the email (${res.status})${hint}:`, msg);
        return { ok: false, kind: "rejected" };
      }
      log.error(`[contact] Resend upstream error (${res.status}):`, msg);
      return { ok: false, kind: "upstream" };
    },
  };
}

/**
 * No API key outside production: nothing is sent. Local development logs the
 * whole message (it is the developer's own test); previews log only the shape.
 */
export function pretendDeliverer({ full, log = console }: { full: boolean; log?: Log }): ContactDeliverer {
  let n = 0;
  return {
    async send(m) {
      n += 1;
      if (full) log.info("[contact] dev mode, not emailed (no RESEND_API_KEY):", m);
      else
        log.info("[contact] preview, not emailed (no RESEND_API_KEY):", {
          name: m.name,
          emailDomain: m.email.split("@")[1] ?? "",
          length: m.message.length,
        });
      return { ok: true, id: `pretend-${n}` };
    },
  };
}
