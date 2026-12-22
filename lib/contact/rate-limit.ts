/**
 * Rate limit for the contact form (design/m8/ARCHITECTURE.md).
 *
 * The real limit is a Vercel WAF rule (POST / and /study, 5 per 10 minutes per
 * IP), which runs before the function. This in-memory limiter is a second,
 * weaker layer: it counts per server instance and forgets on a restart. Step 7
 * swaps in a database limiter behind the same interface.
 */
export interface RateLimiter {
  /**
   * dbDown: the database limiter's call timed out or lost the connection (a
   * fallback decided), so the caller should not wait on the database again.
   */
  hit(key: string): Promise<{ ok: boolean; retryAfterS?: number; dbDown?: true }>;
}

export function memoryLimiter({
  perKey = 5,
  global = 30,
  windowMs = 10 * 60_000,
  now = Date.now,
}: { perKey?: number; global?: number; windowMs?: number; now?: () => number } = {}): RateLimiter {
  /** key → times of its accepted hits (sliding window) */
  const hits = new Map<string, number[]>();
  let all: number[] = [];

  const prune = (t: number) => {
    const from = t - windowMs;
    all = all.filter((x) => x > from);
    for (const [k, list] of hits) {
      const kept = list.filter((x) => x > from);
      if (kept.length) hits.set(k, kept);
      else hits.delete(k);
    }
  };
  const wait = (oldest: number, t: number) => Math.max(1, Math.ceil((oldest + windowMs - t) / 1000));

  return {
    async hit(key) {
      const t = now();
      prune(t);
      const list = hits.get(key) ?? [];
      if (list.length >= perKey) return { ok: false, retryAfterS: wait(list[0], t) };
      if (all.length >= global) return { ok: false, retryAfterS: wait(all[0], t) };
      list.push(t);
      hits.set(key, list);
      all.push(t);
      return { ok: true };
    },
  };
}
