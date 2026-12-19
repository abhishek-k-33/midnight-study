import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { loadChessRapid, type ChessLive } from "./chesscom";

export const CHESS_CACHE_TAG = "live:chesscom";

/**
 * Cached Chess.com Rapid for the scoresheet.
 *
 * `"use cache"` + an `hours` lifetime (revalidate 1 h, expire 1 day) keeps the
 * result in the home page's static shell (PPR): it is filled at build time and
 * refreshed in the background, so visitors never wait on Chess.com.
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
