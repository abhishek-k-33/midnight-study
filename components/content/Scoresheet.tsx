import { Suspense } from "react";
import { getChessRapid } from "@/lib/live/chess";
import { formatAge } from "@/lib/live/snapshot";

/**
 * Chess.com card, "My chess" (DESIGN.md §5.8, §5.17): cream ruled paper beside the
 * board with my **Rapid** rating and how many rapid games I have played. It is
 * about my real chess hobby, so chess words are facts here (the rest of the site
 * uses plain words). Heading kept short: the chip below already says "Live".
 *
 * States (§5.17), all the same size so nothing shifts:
 *  loading  skeleton bars (only if the cached value is not in the static shell)
 *  live     the numbers + green dot "Live"
 *  stale    the last good numbers + hollow dot "Last seen 3h ago"
 *  empty    "—" and a neutral Kalam line, no chip. Honest both when nothing
 *           was ever fetched and when a fetch failed. Never an error message.
 */
export function Scoresheet() {
  return (
    <Suspense fallback={<Sheet live={null} />}>
      <LiveScoresheet />
    </Suspense>
  );
}

async function LiveScoresheet() {
  return <Sheet live={await getChessRapid()} />;
}

const nf = new Intl.NumberFormat("en-US");

function Sheet({ live }: { live: Awaited<ReturnType<typeof getChessRapid>> | null }) {
  const loading = live === null;
  const rapid = live && live.state !== "empty" ? live.value : null;

  return (
    <aside className="scoresheet" aria-labelledby="scoresheet-title" aria-busy={loading || undefined}>
      {/* Separators are CSS ::before dots; one that starts a line is clipped (chess.css). */}
      <p className="scoresheet__head">
        <span className="scoresheet__head-in">
          <span id="scoresheet-title">My chess</span>
          <span>Chess.com</span>
        </span>
      </p>
      <dl className="scoresheet__rating" data-filled={rapid ? "" : undefined}>
        <dt>Rapid</dt>
        <dd>
          {rapid ? (
            rapid.rating
          ) : loading ? (
            // The no-break space gives the empty bar a text baseline, so the row
            // aligns the same as the live number (no shift on loading → live).
            <span className="scoresheet__skel scoresheet__skel--num" aria-hidden="true">
              {"\u00a0"}
            </span>
          ) : (
            <>
              <span aria-hidden="true">—</span>
              <span className="sr-only">no rating right now</span>
            </>
          )}
        </dd>
      </dl>
      <p className="scoresheet__note">
        {rapid ? (
          `${nf.format(rapid.games)} rapid ${rapid.games === 1 ? "game" : "games"} so far.`
        ) : loading ? (
          <span className="scoresheet__skel" aria-hidden="true" />
        ) : (
          "Off the board for now. Probably reading."
        )}
      </p>
      <ol className="scoresheet__rows" aria-hidden="true">
        {[1, 2, 3].map((n) => (
          <li key={n}>
            <span>{n}.</span>
            <span />
            <span />
          </li>
        ))}
      </ol>
      <p className="scoresheet__chip">
        {live?.state === "live" ? (
          <>
            <span className="scoresheet__dot" aria-hidden="true" />
            Live
          </>
        ) : live?.state === "stale" ? (
          <>
            <span className="scoresheet__dot scoresheet__dot--stale" aria-hidden="true" />
            <span>
              Last seen <time dateTime={live.fetchedAt}>{formatAge(live.fetchedAt, live.checkedAt)}</time>
            </span>
          </>
        ) : null}
      </p>
    </aside>
  );
}
