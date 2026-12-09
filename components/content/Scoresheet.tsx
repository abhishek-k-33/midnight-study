import { PlaceholderTag } from "./PlaceholderTag";

/**
 * Lichess scoresheet (DESIGN.md §5.8, §5.17): cream ruled paper beside the
 * board. Milestone 3 ships the **empty** state only (designed Kalam copy, no
 * chip, no numbers); live / stale / loading arrive with the data in milestone 7.
 * Same size in every state, so the live data will not shift the layout.
 */
export function Scoresheet() {
  return (
    <aside className="scoresheet" aria-labelledby="scoresheet-title">
      <p className="scoresheet__head">
        <span id="scoresheet-title">Scoresheet</span>
        <span aria-hidden="true">·</span>
        <span>Lichess</span>
      </p>
      <dl className="scoresheet__rating">
        <dt>Rapid</dt>
        <dd>
          <span aria-hidden="true">—</span>
          <span className="sr-only">no rating yet</span>
        </dd>
      </dl>
      <p className="scoresheet__empty">No games yet this week. Probably reading.</p>
      <ol className="scoresheet__rows" aria-hidden="true">
        {[1, 2, 3].map((n) => (
          <li key={n}>
            <span>{n}.</span>
            <span />
            <span />
          </li>
        ))}
      </ol>
      <PlaceholderTag tone="paper" className="scoresheet__tag" />
    </aside>
  );
}
