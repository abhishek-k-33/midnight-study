import type { MessageNotice } from "@/lib/admin/copy";
import { getReadingRow, getStatus, listMessages, type ListParams } from "@/lib/admin/data";
import { ChessRefresh } from "./ChessRefresh";
import { Messages } from "./Messages";
import { ReadingForm } from "./ReadingForm";
import { StatusPanel } from "./StatusPanel";

/**
 * Server: the signed-in owner's page. The three reads run together; one that
 * fails only blanks its own section (design/m7/ADMIN.md §11).
 * Messages + Reading use the owner's token (RLS); Status uses the service
 * role, reached only here, after the admin check passed.
 */
export async function Dashboard({
  token,
  params,
  notice,
}: {
  token: string;
  params: ListParams;
  notice: MessageNotice | null;
}) {
  const [messages, reading, status] = await Promise.allSettled([
    listMessages(token, params),
    getReadingRow(token),
    getStatus(),
  ]);
  // Fixed when this render ran (server only), for "3h ago" texts.
  const now = new Date().toISOString();
  const statusValue = status.status === "fulfilled" ? status.value : null;
  const readingValue = reading.status === "fulfilled" && reading.value.ok ? reading.value.data : null;

  return (
    <div className="admin-grid">
      <section id="messages" tabIndex={-1} className="admin-section admin-section--wide" aria-labelledby="h-messages">
        <h2 id="h-messages" className="admin-section__title">
          Messages
        </h2>
        {messages.status === "fulfilled" && messages.value.ok ? (
          <Messages list={messages.value.data} params={params} notice={notice} now={now} />
        ) : (
          <SectionError what="messages" />
        )}
      </section>

      <section id="reading" tabIndex={-1} className="admin-section" aria-labelledby="h-reading">
        <h2 id="h-reading" className="admin-section__title">
          Currently reading
        </h2>
        {readingValue ? (
          <ReadingForm initial={readingValue.values} source={readingValue.source} />
        ) : (
          <SectionError what="the book" />
        )}
      </section>

      <section id="chess" tabIndex={-1} className="admin-section" aria-labelledby="h-chess">
        <h2 id="h-chess" className="admin-section__title">
          Chess.com
        </h2>
        <p className="admin-section__lede">
          Fetch the Rapid rating now and refresh the site&rsquo;s copy. Visitors see it on their next visit.
        </p>
        <ChessRefresh
          disabledReason={
            statusValue && !statusValue.service
              ? "Service key missing: Chess snapshots can't be saved here."
              : null
          }
        />
      </section>

      <section id="status" tabIndex={-1} className="admin-section admin-section--wide" aria-labelledby="h-status">
        <h2 id="h-status" className="admin-section__title">
          Status
        </h2>
        {statusValue ? (
          <StatusPanel status={statusValue} reading={readingValue} now={now} />
        ) : (
          <SectionError what="the status" />
        )}
      </section>
    </div>
  );
}

function SectionError({ what }: { what: string }) {
  return (
    <p className="admin-note admin-note--bad" role="alert">
      Couldn&rsquo;t load {what}.{" "}
      <a href="/admin" className="admin-link">
        Reload
      </a>
    </p>
  );
}
