import { markReadAction } from "@/lib/admin/actions";
import type { ListParams, Message } from "@/lib/admin/data";
import { formatUtc } from "@/lib/admin/time";
import { formatAge } from "@/lib/live/snapshot";

/**
 * Server: one message on a paper card. The text is untrusted, so it is
 * rendered as plain text only (React escapes it; white-space: pre-wrap),
 * never as HTML. The body sits in <details> (no JS needed). Mark read/unread
 * is a plain form with hidden fields; the action redirects back to this view.
 */
export function MessageItem({ message: m, params, now }: { message: Message; params: ListParams; now: string }) {
  const unread = m.read_at === null;
  const titleId = `m-${m.id}-from`;
  const subject = encodeURIComponent("Re: your message on my portfolio");

  return (
    <article
      id={`m-${m.id}`}
      tabIndex={-1}
      className={unread ? "admin-msg admin-msg--unread" : "admin-msg"}
      aria-labelledby={titleId}
    >
      <header className="admin-msg__head">
        <h3 id={titleId} className="admin-msg__from">
          {m.name}
        </h3>
        {unread && (
          <span className="admin-pill">
            <span className="admin-pill__dot" aria-hidden="true" />
            Unread
          </span>
        )}
        {m.status === "failed" && (
          <span className="admin-pill admin-pill--bad">Email to you failed{m.error_kind ? ` (${m.error_kind})` : ""}</span>
        )}
      </header>
      <p className="admin-msg__meta">
        <a href={`mailto:${encodeURIComponent(m.email).replace(/%40/g, "@")}?subject=${subject}`} className="admin-msg__email">
          {m.email}
        </a>
        <span aria-hidden="true"> · </span>
        <time dateTime={m.created_at} className="admin-mono">
          {formatUtc(m.created_at)}
        </time>{" "}
        <span className="admin-mono">({formatAge(m.created_at, now)})</span>
      </p>
      <details className="admin-msg__body" open={unread}>
        <summary>Message</summary>
        <p className="admin-msg__text">{m.message}</p>
      </details>
      <form action={markReadAction} className="admin-msg__actions">
        <input type="hidden" name="id" value={m.id} />
        <input type="hidden" name="read" value={unread ? "1" : "0"} />
        <input type="hidden" name="view" value={params.view} />
        {params.before && params.bid && (
          <>
            <input type="hidden" name="before" value={params.before} />
            <input type="hidden" name="bid" value={params.bid} />
          </>
        )}
        <button type="submit" className="pill admin-pill-btn">
          {unread ? "Mark as read" : "Mark as unread"}
          <span className="sr-only"> (message from {m.name})</span>
        </button>
      </form>
    </article>
  );
}
