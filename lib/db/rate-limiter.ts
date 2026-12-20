import "server-only";
import type { RateLimiter } from "@/lib/contact/rate-limit";
import { hashIp } from "./contact-store";
import { dbRpc, type DbDeps } from "./rest";

/**
 * Step 7: the contact rate limit kept in the database, so it holds across
 * server instances and restarts. Backed by `public.contact_rate_hit`
 * (supabase/migrations/20261220120000_init.sql): it records the attempt and
 * answers true (go on) or false (too many). Same limits as the memory
 * limiter: 5 per IP and 30 overall per 10 minutes. The key is the IP's HMAC
 * (hashIp); the raw IP is never sent.
 *
 * Database down (any failure, or an answer that is not a boolean) → the
 * `fallback` limiter decides (the per-instance memory limiter). Real people
 * are never blocked just because the database is unreachable; the host's WAF
 * rule is still in front. Only the failure kind is logged.
 *
 * A timeout or network failure also sets `dbDown`, so processContact skips
 * saving for that request (a hanging database then costs ~3 s, not 9).
 *
 * The RPC returns only a boolean, so a blocked hit has no retryAfterS.
 */
export const DB_LIMITS = { windowSeconds: 600, perIp: 5, global: 30 } as const;

export function dbLimiter(opts: {
  salt: string;
  fallback: RateLimiter;
  deps?: DbDeps;
  log?: Pick<Console, "warn">;
}): RateLimiter {
  const log = opts.log ?? console;
  return {
    async hit(ip) {
      const r = await dbRpc(
        "contact_rate_hit",
        {
          p_ip_hash: hashIp(ip, opts.salt),
          p_window_seconds: DB_LIMITS.windowSeconds,
          p_max_per_ip: DB_LIMITS.perIp,
          p_max_global: DB_LIMITS.global,
        },
        opts.deps,
      );
      if (r.ok && typeof r.data === "boolean") return { ok: r.data };
      const kind = r.ok ? "shape" : r.kind;
      log.warn("[contact] DB rate limit unavailable, using the memory limiter:", kind);
      const verdict = await opts.fallback.hit(ip);
      return kind === "timeout" || kind === "network" ? { ...verdict, dbDown: true } : verdict;
    },
  };
}
