"use server";

import { headers } from "next/headers";
import { contactConfig } from "./config";
import { pretendDeliverer, resendDeliverer } from "./deliver";
import { clientIp } from "./ip";
import { processContact } from "./process";
import { memoryLimiter } from "./rate-limit";
import { echo, readValues, type ContactState } from "./schema";

/**
 * Per server instance (a second layer behind the host's rate-limit rule): 5
 * per IP per 10 minutes. Only real sends also get the global cap (30 per
 * instance per 10 minutes, which guards the Resend quota); pretend sends
 * (local, previews) have no quota to guard.
 */
const liveLimiter = memoryLimiter();
const pretendLimiter = memoryLimiter({ global: Infinity });
/** One pretend deliverer per instance, so its ids count up. */
let pretend: ReturnType<typeof pretendDeliverer> | undefined;

/**
 * The contact form's Server Action (design/m8/ARCHITECTURE.md), used through
 * useActionState: with JS it returns the new state; without JS the page is
 * POSTed and rendered again with that state. Never throws for an expected
 * failure.
 */
export async function sendContact(prev: ContactState, formData: FormData): Promise<ContactState> {
  const n = (prev?.n ?? 0) + 1;
  try {
    const ip = clientIp(await headers());
    const cfg = contactConfig();
    const deliverer =
      cfg.mode === "live"
        ? resendDeliverer(cfg)
        : cfg.mode === "pretend"
          ? (pretend ??= pretendDeliverer({ full: process.env.NODE_ENV === "development" }))
          : null;
    const limiter = cfg.mode === "live" ? liveLimiter : pretendLimiter;
    return await processContact(formData, { ip, n }, { limiter, deliverer, mode: cfg.mode });
  } catch (e) {
    console.error("[contact] unexpected error:", (e as Error)?.message ?? e);
    return { status: "error", reason: "failed", values: echo(readValues(formData)), n };
  }
}
