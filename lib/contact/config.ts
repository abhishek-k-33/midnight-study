import "server-only";
import { site } from "@/content/site";

/**
 * How the contact form sends (design/m8/ARCHITECTURE.md). Read at call time
 * from server-only env vars (never NEXT_PUBLIC_, never next.config env):
 *   live          RESEND_API_KEY is set: send through Resend
 *   unconfigured  no key on the production deployment: tell the visitor to email directly
 *   pretend       no key anywhere else (local dev, local `next start`, previews): log only
 */
export type ContactMode = "live" | "pretend" | "unconfigured";

export interface ContactConfig {
  mode: ContactMode;
  apiKey?: string;
  to: string;
  from: string;
}

/** Resend's shared test sender: it only delivers to the Resend account's own address. */
export const DEFAULT_FROM = "Portfolio contact <onboarding@resend.dev>";

type Env = Record<string, string | undefined>;

/**
 * live: a key is set, so emails are really sent (any environment).
 * unconfigured: no key on the Vercel production deployment; the form asks
 *   visitors to email directly instead of pretending.
 * pretend: no key anywhere else (local dev, next start, Vercel previews); the
 *   form says "sent" and only logs. So pretend mode never runs on the live
 *   site, but a non-Vercel production host without VERCEL_ENV would pretend:
 *   set RESEND_API_KEY there.
 */
export function contactConfig(env: Env = process.env): ContactConfig {
  const apiKey = env.RESEND_API_KEY?.trim() || undefined;
  const to = env.CONTACT_TO_EMAIL?.trim() || site.email;
  const from = env.CONTACT_FROM_EMAIL?.trim() || DEFAULT_FROM;
  if (apiKey) return { mode: "live", apiKey, to, from };
  return { mode: env.VERCEL_ENV === "production" ? "unconfigured" : "pretend", to, from };
}
