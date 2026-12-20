import "server-only";
import { z } from "zod";
import { dbConfigured } from "@/lib/db/rest";
import { liveSnapshotStore } from "@/lib/db/snapshot-store";
import { memoryStore, withSnapshot, type Fetched, type LiveValue, type SnapshotStore } from "./snapshot";

/**
 * Chess.com public stats (PLAN.md milestone 7; Risks: "Chess.com public API
 * slow, down or changed"). No key. Only **Rapid** leaves this module, as a
 * rating and a game count: Bullet (and every other mode) is never read.
 *
 * Endpoint shape (checked 2026-12-20):
 *   { chess_rapid: { last: { rating, date, rd }, best: {…}, record: { win, loss, draw } },
 *     chess_bullet: {…}, chess_blitz: {…}, chess_daily: {…}, fide, tactics, … }
 */

export const CHESSCOM_USER = "mysticaldude";
export const CHESSCOM_STATS_URL = `https://api.chess.com/pub/player/${CHESSCOM_USER}/stats`;
export const FETCH_TIMEOUT_MS = 3000;
/** Generic client name: never personal contact details. */
const USER_AGENT = "midnight-study-portfolio/1.0";

const count = z.number().int().nonnegative();

/**
 * Tolerant: unknown keys (other modes, new fields) are ignored and stripped;
 * only the fields we show are required. `draw` may be absent on a new account.
 */
const statsSchema = z.object({
  chess_rapid: z
    .object({
      last: z.object({ rating: z.number().int().positive() }),
      record: z.object({ win: count, loss: count, draw: count.optional().default(0) }),
    })
    .optional(),
});

/** Everything the site may know about my chess. Nothing else is exported. */
export const rapidSchema = z.strictObject({ rating: z.number().int().positive(), games: count });
export type Rapid = z.infer<typeof rapidSchema>;

export type ChessStatsResult =
  | { ok: true; rapid: Rapid; fetchedAt: string }
  | { ok: false; kind: "timeout" | "http" | "shape" | "network" };

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

/**
 * One read of the stats endpoint with a 3 s timeout (covers the body too).
 * Never throws. A missing `chess_rapid` counts as "shape": the page then falls
 * back to the last good value, or to the empty copy.
 */
export async function fetchChessStats(
  fetchImpl: FetchLike = fetch,
  opts: { timeoutMs?: number; now?: () => Date } = {},
): Promise<ChessStatsResult> {
  const signal = AbortSignal.timeout(opts.timeoutMs ?? FETCH_TIMEOUT_MS);
  let body: unknown;
  try {
    const res = await fetchImpl(CHESSCOM_STATS_URL, {
      signal,
      headers: { accept: "application/json", "user-agent": USER_AGENT },
    });
    if (!res.ok) {
      // Free the connection: the error body is never read.
      res.body?.cancel().catch(() => {});
      return { ok: false, kind: "http" };
    }
    try {
      body = await res.json();
    } catch (err) {
      return { ok: false, kind: isTimeout(err, signal) ? "timeout" : "shape" };
    }
  } catch (err) {
    return { ok: false, kind: isTimeout(err, signal) ? "timeout" : "network" };
  }

  const parsed = statsSchema.safeParse(body);
  const rapid = parsed.success ? parsed.data.chess_rapid : undefined;
  if (!rapid) return { ok: false, kind: "shape" };

  const { win, loss, draw } = rapid.record;
  return {
    ok: true,
    // Built field by field: nothing else from the response can leak out.
    rapid: { rating: rapid.last.rating, games: win + loss + draw },
    fetchedAt: (opts.now?.() ?? new Date()).toISOString(),
  };
}

function isTimeout(err: unknown, signal: AbortSignal): boolean {
  if (signal.aborted) return true;
  return err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
}

export type ChessLive = LiveValue<Rapid>;

/**
 * Supabase `live_snapshot` when SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are
 * set, else per-process memory. Chosen once, on first use.
 */
let defaultStore: SnapshotStore | undefined;
function getDefaultStore(): SnapshotStore {
  defaultStore ??= dbConfigured() ? liveSnapshotStore() : memoryStore();
  return defaultStore;
}
/** The live_snapshot row key; must match its check `^[a-z0-9_-]{1,40}$`. */
export const CHESS_SNAPSHOT_KEY = "chesscom";

/**
 * Live → stale → empty for the scoresheet. Uncached: the cached accessor is
 * `getChessRapid` in ./chess (it needs Next's cache APIs, so tests use this).
 */
export async function loadChessRapid(
  deps: {
    fetchImpl?: FetchLike;
    store?: SnapshotStore;
    now?: () => Date;
    timeoutMs?: number;
    log?: (m: string) => void;
  } = {},
): Promise<ChessLive> {
  return withSnapshot<Rapid>({
    key: CHESS_SNAPSHOT_KEY,
    value: rapidSchema,
    store: deps.store ?? getDefaultStore(),
    now: deps.now,
    log: deps.log,
    fetch: async (): Promise<Fetched<Rapid>> => {
      const r = await fetchChessStats(deps.fetchImpl, { timeoutMs: deps.timeoutMs, now: deps.now });
      return r.ok ? { ok: true, value: r.rapid, fetchedAt: r.fetchedAt } : r;
    },
  });
}
