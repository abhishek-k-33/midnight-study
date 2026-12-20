import "server-only";
import { z } from "zod";
import { contactConfig, type ContactMode } from "@/lib/contact/config";
import { fallbackReading } from "@/lib/db/reading-source";
import { dbConfigured, dbInsert, dbSelect, dbUpdate, type DbDeps, type DbFailureKind, type DbFilter } from "@/lib/db/rest";
import { CHESS_SNAPSHOT_KEY } from "@/lib/live/chesscom";
import { authConfig } from "./config";
import type { ReadingRow, ReadingValues } from "./reading-form";

/**
 * Data access for /admin (design/m7/ADMIN.md §7).
 *
 * - Messages and Reading: the admin's own token (`as: { token }`), so RLS is a
 *   second lock behind the app check (contact_message_admin_select/update,
 *   reading_admin_*).
 * - Status: the service role, because live_snapshot has no grants for
 *   `authenticated`. Callers only reach it after the admin check passed.
 * Every function returns a result and never throws (rest.ts rules).
 */

type Deps = Pick<DbDeps, "env" | "fetchImpl" | "timeoutMs">;

// ---------- messages ----------

export const MESSAGE_COLUMNS = ["id", "created_at", "name", "email", "message", "status", "error_kind", "read_at"] as const;
export const PAGE_SIZE = 50;

export const messageSchema = z.object({
  id: z.uuid(),
  created_at: z.string(),
  name: z.string(),
  email: z.string(),
  message: z.string(),
  status: z.enum(["received", "sent", "failed", "spam"]),
  error_kind: z.string().nullable(),
  read_at: z.string().nullable(),
});
export type Message = z.infer<typeof messageSchema>;

export type MessageView = "inbox" | "spam";
/** `before` + `bid`: the cursor = (created_at, id) of the last row shown. */
export type ListParams = { view: MessageView; before?: string; bid?: string };

const viewSchema = z.enum(["inbox", "spam"]);
const beforeSchema = z.iso.datetime({ offset: true });

/**
 * Query string → list params; anything odd falls back to the defaults. The
 * cursor needs both halves (time and id), or it is dropped (= newest page).
 */
export function parseListParams(sp: { view?: unknown; before?: unknown; bid?: unknown }): ListParams {
  const first = (v: unknown) => (Array.isArray(v) ? v[0] : v);
  const view = viewSchema.safeParse(first(sp.view));
  const before = beforeSchema.safeParse(first(sp.before));
  const bid = z.uuid().safeParse(first(sp.bid));
  return {
    view: view.success ? view.data : "inbox",
    ...(before.success && bid.success ? { before: before.data, bid: bid.data } : {}),
  };
}

export type MessageList = { messages: Message[]; more: boolean };

export async function listMessages(
  token: string,
  params: ListParams,
  deps: Deps = {},
): Promise<{ ok: true; data: MessageList } | { ok: false; kind: DbFailureKind }> {
  const filters: DbFilter[] = [["status", params.view === "spam" ? "eq" : "neq", "spam"]];
  // Keyset on (created_at, id): two messages in the same instant are never skipped.
  const keyset =
    params.before && params.bid
      ? {
          after: [
            ["created_at", params.before],
            ["id", params.bid],
          ] as const,
          dir: "desc" as const,
        }
      : undefined;
  const r = await dbSelect(
    "contact_message",
    {
      columns: MESSAGE_COLUMNS,
      filters,
      keyset,
      order: [
        { column: "created_at", dir: "desc" },
        { column: "id", dir: "desc" },
      ],
      limit: PAGE_SIZE,
    },
    { ...deps, as: { token } },
  );
  if (!r.ok) return { ok: false, kind: r.kind };
  const rows = z.array(messageSchema).safeParse(r.data);
  if (!rows.success) return { ok: false, kind: "shape" };
  return { ok: true, data: { messages: rows.data, more: rows.data.length === PAGE_SIZE } };
}

/** Sets or clears read_at. 0 rows back = not found (or hidden by RLS). */
export async function setRead(
  token: string,
  id: string,
  read: boolean,
  deps: Deps & { now?: () => Date } = {},
): Promise<{ ok: true } | { ok: false; why: "not-found" | "db" }> {
  if (!z.uuid().safeParse(id).success) return { ok: false, why: "not-found" };
  const r = await dbUpdate(
    "contact_message",
    { read_at: read ? (deps.now?.() ?? new Date()).toISOString() : null },
    { filters: [["id", "eq", id]], returning: ["id"] },
    { ...deps, as: { token } },
  );
  if (!r.ok) return { ok: false, why: "db" };
  return r.data.length > 0 ? { ok: true } : { ok: false, why: "not-found" };
}

// ---------- reading ----------

const READING_ROW_COLUMNS = ["title", "author", "page", "total_pages", "note", "updated_at"] as const;
const readingRowSchema = z.object({
  title: z.string(),
  author: z.string(),
  page: z.number(),
  total_pages: z.number(),
  note: z.string(),
  updated_at: z.string().nullable().optional(),
});

export type ReadingPrefill = { values: ReadingValues; updatedAt: string | null; source: "db" | "fallback" };

/** The form's starting values: the DB row, or content/reading.ts when there is none. */
export async function getReadingRow(
  token: string,
  deps: Deps & { fallback?: ReturnType<typeof fallbackReading> } = {},
): Promise<{ ok: true; data: ReadingPrefill } | { ok: false; kind: DbFailureKind }> {
  const r = await dbSelect(
    "reading",
    { columns: READING_ROW_COLUMNS, eq: { id: 1 }, limit: 1 },
    { ...deps, as: { token } },
  );
  if (!r.ok) return { ok: false, kind: r.kind };
  if (r.data.length > 0) {
    const row = readingRowSchema.safeParse(r.data[0]);
    if (!row.success) return { ok: false, kind: "shape" };
    const d = row.data;
    return {
      ok: true,
      data: {
        values: { title: d.title, author: d.author, page: String(d.page), pages: String(d.total_pages), note: d.note },
        updatedAt: d.updated_at ?? null,
        source: "db",
      },
    };
  }
  const fb = deps.fallback !== undefined ? deps.fallback : fallbackReading();
  return {
    ok: true,
    data: {
      values: fb
        ? { title: fb.title, author: fb.author, page: String(fb.page), pages: String(fb.pages), note: fb.note }
        : { title: "", author: "", page: "", pages: "", note: "" },
      updatedAt: null,
      source: "fallback",
    },
  };
}

/**
 * PATCH, then INSERT if there was no row (design/m7/ADMIN.md §7). Never an
 * upsert: PostgREST's merge-duplicates would also SET id, and authenticated
 * has no update(id) grant. `id` is never in the PATCH body; isbn is left as is.
 */
export async function saveReading(
  token: string,
  row: ReadingRow,
  deps: Deps = {},
): Promise<{ ok: true } | { ok: false; kind: DbFailureKind; status?: number }> {
  const user = { ...deps, as: { token } };
  const patch = () =>
    dbUpdate(
      "reading",
      { title: row.title, author: row.author, page: row.page, total_pages: row.total_pages, note: row.note },
      { filters: [["id", "eq", 1]], returning: ["id"] },
      user,
    );
  const p = await patch();
  if (!p.ok) return p;
  if (p.data.length > 0) return { ok: true };

  const ins = await dbInsert("reading", { id: 1, ...row }, user);
  if (ins.ok) return { ok: true };
  // Someone inserted between our PATCH and INSERT: patch that row instead.
  if (ins.kind === "http" && ins.status === 409) {
    const again = await patch();
    if (again.ok && again.data.length > 0) return { ok: true };
    return again.ok ? { ok: false, kind: "http", status: 409 } : again;
  }
  return ins;
}

// ---------- status ----------

const snapshotRowSchema = z.object({
  key: z.string(),
  fetched_at: z.string().nullable(),
  checked_at: z.string(),
  ok: z.boolean(),
  error: z.string().nullable(),
});
export type SnapshotRow = z.infer<typeof snapshotRowSchema>;

export type AdminStatus = {
  /** SUPABASE_URL + SUPABASE_ANON_KEY (always true on a rendered dashboard). */
  auth: boolean;
  /** SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY: snapshots + site Reading from the DB. */
  service: boolean;
  contactMode: ContactMode;
  chess: { ok: true; row: SnapshotRow | null } | { ok: false; kind: DbFailureKind } | { ok: false; kind: "off" };
};

/** Service role. Call only after the admin check passed. */
export async function getStatus(deps: Deps = {}): Promise<AdminStatus> {
  const env = deps.env ?? process.env;
  const base = { auth: authConfig(env) !== null, service: dbConfigured(env), contactMode: contactConfig(env).mode };
  if (!base.service) return { ...base, chess: { ok: false, kind: "off" } };
  const r = await dbSelect(
    "live_snapshot",
    { columns: ["key", "fetched_at", "checked_at", "ok", "error"], eq: { key: CHESS_SNAPSHOT_KEY }, limit: 1 },
    { ...deps, env },
  );
  if (!r.ok) return { ...base, chess: { ok: false, kind: r.kind } };
  if (r.data.length === 0) return { ...base, chess: { ok: true, row: null } };
  const row = snapshotRowSchema.safeParse(r.data[0]);
  return { ...base, chess: row.success ? { ok: true, row: row.data } : { ok: false, kind: "shape" } };
}
