/**
 * The visitor's IP, used only as the rate-limit key.
 *
 * Hosting assumption: Vercel. Vercel's edge sets x-vercel-forwarded-for and
 * x-real-ip itself and overwrites whatever the client sent, so those are
 * trusted first. x-forwarded-for comes last: elsewhere its first hop can be
 * set by the client, so a sender could pick a fresh "IP" per request. The
 * per-instance global cap (rate-limit.ts) is the backstop for that: it guards
 * the email quota, at the cost that a flood can briefly block real visitors
 * too (they then see the "email me directly" fallback).
 */
type HeaderGetter = { get(name: string): string | null };

const firstHop = (v: string | null) => v?.split(",")[0]?.trim() || "";

export function clientIp(h: HeaderGetter): string {
  return (
    firstHop(h.get("x-vercel-forwarded-for")) ||
    firstHop(h.get("x-real-ip")) ||
    firstHop(h.get("x-forwarded-for")) ||
    "unknown"
  );
}
