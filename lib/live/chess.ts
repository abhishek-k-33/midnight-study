import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { loadChessRapid, type ChessLive } from "./chesscom";

export const CHESS_CACHE_TAG = "live:chesscom";

/**
 * Cached Chess.com Rapid for the scoresheet.
 *
 * `"use cache"` + an `hours` lifetime (revalidate 1 h, expire 1 day) keeps the
 * result in the home page's static shell (PPR): it is filled at build time and
 * refreshed in the background, so visitors usually never wait on Chess.com.
 * Exception: once an entry has expired (1 day for "hours", 1 hour for
 * "minutes") with no traffic, the next request refills it and that visitor
 * sees the scoresheet skeleton. Worst case ~6 s: the 3 s Chess.com timeout,
 * then the snapshot write (fail) and read (get) run together, each with the
 * 3 s DB timeout. Usually well under 1 s.
 * A stale or empty result uses `minutes` instead (revalidate 1 min, expire 1 h,
 * still long enough to be prerendered) so a recovery shows up soon.
 * Docs: node_modules/next/dist/docs/app/api-reference/functions/cacheLife.md
 * ("Conditional cache lifetimes", "Prerendering behavior").
 *
 * The result is plain JSON (serializable) and never throws.
 */
export async function getChessRapid(): Promise<ChessLive> {
  "use cache";
  cacheTag(CHESS_CACHE_TAG);
  const live = await loadChessRapid();
  // Two calls, not a ternary: cacheLife's typed overloads take each profile
  // name as its own literal type.
  if (live.state === "live") cacheLife("hours");
  else cacheLife("minutes");
  return live;
}
