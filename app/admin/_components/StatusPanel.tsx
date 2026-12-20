import type { AdminStatus, ReadingPrefill } from "@/lib/admin/data";
import { formatUtc } from "@/lib/admin/time";
import { formatAge } from "@/lib/live/snapshot";

const CONTACT_MODE: Record<AdminStatus["contactMode"], string> = {
  live: "Live: messages are emailed to you (Resend).",
  pretend: "Pretend: nothing is emailed; messages go to the server log.",
  unconfigured: "Off: RESEND_API_KEY is missing, so the form asks visitors to email you.",
};

/**
 * Server: a plain <dl> of how the site is wired (design/m7/ADMIN.md §7
 * "Status", §11). live_snapshot.error is only ever "upstream <kind>"; it is
 * fine for the verified admin, never for visitors.
 */
export function StatusPanel({
  status,
  reading,
  now,
}: {
  status: AdminStatus;
  reading: ReadingPrefill | null;
  now: string;
}) {
  const when = (iso: string) => (
    <>
      <time dateTime={iso} className="admin-mono">
        {formatUtc(iso)}
      </time>{" "}
      <span className="admin-mono">({formatAge(iso, now)})</span>
    </>
  );
  const chess = status.chess;

  return (
    <dl className="admin-dl">
      <div>
        <dt>Sign-in</dt>
        <dd>{status.auth ? "On (Supabase Auth, GitHub)." : "Off."}</dd>
      </div>
      <div>
        <dt>Service key</dt>
        <dd>
          {status.service
            ? "Set: Chess snapshots and Reading on the site come from the database."
            : "Service key missing: Chess snapshots and Reading on the site use the fallback."}
        </dd>
      </div>
      <div>
        <dt>Chess.com snapshot</dt>
        <dd>
          {!chess.ok ? (
            chess.kind === "off" ? (
              "Not stored (no service key)."
            ) : (
              `Couldn't read it (${chess.kind}).`
            )
          ) : chess.row === null ? (
            "No data yet."
          ) : (
            <>
              Last good value: {chess.row.fetched_at ? when(chess.row.fetched_at) : "none yet"}.
              <br />
              Last check: {when(chess.row.checked_at)}, {chess.row.ok ? "ok" : `failed${chess.row.error ? ` (${chess.row.error})` : ""}`}.
            </>
          )}
        </dd>
      </div>
      <div>
        <dt>Currently reading</dt>
        <dd>
          {reading === null
            ? "Unknown (couldn't load)."
            : reading.source === "db"
              ? reading.updatedAt
                ? <>From the database, saved {when(reading.updatedAt)}.</>
                : "From the database."
              : "No row yet: the site shows content/reading.ts."}
        </dd>
      </div>
      <div>
        <dt>Contact form</dt>
        <dd>{CONTACT_MODE[status.contactMode]}</dd>
      </div>
    </dl>
  );
}
