import { adminHref, MESSAGE_NOTICES, type MessageNotice } from "@/lib/admin/copy";
import type { ListParams, MessageList } from "@/lib/admin/data";
import { PAGE_SIZE } from "@/lib/admin/data";
import { MessageItem } from "./MessageItem";

/**
 * Server: Inbox | Spam tabs (plain links, aria-current), the list, and an
 * "Older" link (`?before=<created_at of the last row>`). No JS needed.
 */
export function Messages({
  list,
  params,
  notice,
  now,
}: {
  list: MessageList;
  params: ListParams;
  notice: MessageNotice | null;
  now: string;
}) {
  const { messages, more } = list;
  const unread = messages.filter((m) => m.read_at === null).length;
  const spam = params.view === "spam";
  const last = messages.at(-1);

  return (
    <>
      <nav aria-label="Message folders" className="admin-tabs">
        <a href={adminHref({ hash: "messages" })} className="admin-tab" aria-current={spam ? undefined : "page"}>
          Inbox
        </a>
        <a
          href={adminHref({ view: "spam", hash: "messages" })}
          className="admin-tab"
          aria-current={spam ? "page" : undefined}
        >
          Spam
        </a>
      </nav>

      <div role="status" aria-live="polite" className="admin-status-line">
        {notice && (
          <p className={notice === "failed" || notice === "missing" ? "admin-note admin-note--bad" : "admin-note"}>
            {MESSAGE_NOTICES[notice]}
          </p>
        )}
      </div>

      <p className="admin-count">
        {messages.length === 0
          ? spam
            ? "No spam."
            : "No messages yet."
          : `${unread} unread of the latest ${Math.min(messages.length, PAGE_SIZE)}${params.before ? " (older page)" : ""}.`}
        {spam && " Spam is deleted after 30 days."}
      </p>

      {messages.length > 0 && (
        <ol className="admin-messages" aria-label={spam ? "Spam messages" : "Inbox messages"}>
          {messages.map((m) => (
            <li key={m.id}>
              <MessageItem message={m} params={params} now={now} />
            </li>
          ))}
        </ol>
      )}

      {(more || params.before) && (
        <p className="admin-pager">
          {params.before && (
            <a href={adminHref({ view: params.view, hash: "messages" })} className="admin-link">
              Newest
            </a>
          )}
          {more && last && (
            <a
              href={adminHref({ view: params.view, before: last.created_at, bid: last.id, hash: "messages" })}
              className="admin-link"
            >
              Older
            </a>
          )}
        </p>
      )}
    </>
  );
}
