import "server-only";
import { z } from "zod";
import type { FailureKind, Snapshot, SnapshotStore } from "@/lib/live/snapshot";
import { dbSelect, dbUpsert, type DbDeps } from "./rest";

/**
 * `SnapshotStore` backed by `public.live_snapshot` (supabase/migrations/
 * 20261220120000_init.sql; service_role has select/insert/update only).
 *
 * Columns: key, payload (jsonb object, ≤ 64 KiB), fetched_at, checked_at,
 * ok, error (≤ 500 chars). Checks: payload and fetched_at are null together;
 * ok ⇒ payload not null; ok ⇒ error null.
 *
 * - put (success): upsert every column: payload = the value, fetched_at,
 *   checked_at = now, ok = true, error = null.
 * - fail (failure): upsert only key, checked_at, ok = false, error. PostgREST's
 *   merge-duplicates updates only the columns sent, so the last good payload
 *   and fetched_at stay ("LAST SEEN 3H AGO"). A first-ever failure inserts a
 *   row with payload/fetched_at null, which the checks allow.
 * - get: returns `{ value, fetchedAt }` or null. The caller validates it.
 *
 * Errors throw a generic Error (no row contents); withSnapshot catches and
 * logs only that the save/read failed.
 */

const TABLE = "live_snapshot";
const READ_COLUMNS = ["key", "payload", "fetched_at"] as const;
const KEY = /^[a-z0-9_-]{1,40}$/;
const MAX_PAYLOAD_BYTES = 65536;

const snapshotIn = z.object({
  value: z.record(z.string(), z.unknown()),
  fetchedAt: z.iso.datetime({ offset: true }),
});

const rowOut = z.object({
  key: z.string(),
  payload: z.record(z.string(), z.unknown()).nullable(),
  fetched_at: z.string().nullable(),
});

export type LiveSnapshotStoreDeps = DbDeps & { now?: () => Date };

export function liveSnapshotStore(deps: LiveSnapshotStoreDeps = {}): SnapshotStore {
  const now = deps.now ?? (() => new Date());

  return {
    async get(key) {
      checkKey(key);
      const r = await dbSelect(TABLE, { columns: READ_COLUMNS, eq: { key }, limit: 1 }, deps);
      if (!r.ok) throw new Error(`live_snapshot read failed (${r.kind})`);
      const row = rowOut.safeParse(r.data[0]);
      if (!row.success || row.data.payload === null || row.data.fetched_at === null) return null;
      return { value: row.data.payload, fetchedAt: row.data.fetched_at } satisfies Snapshot<unknown>;
    },

    async put(key, payload) {
      checkKey(key);
      const snap = snapshotIn.safeParse(payload);
      if (!snap.success) throw new Error("live_snapshot: not a snapshot");
      if (Buffer.byteLength(JSON.stringify(snap.data.value)) > MAX_PAYLOAD_BYTES) {
        throw new Error("live_snapshot: payload too large");
      }
      const r = await dbUpsert(
        TABLE,
        {
          key,
          payload: snap.data.value,
          fetched_at: snap.data.fetchedAt,
          checked_at: now().toISOString(),
          ok: true,
          error: null,
        },
        { onConflict: ["key"] },
        deps,
      );
      if (!r.ok) throw new Error(`live_snapshot write failed (${r.kind})`);
    },

    async fail(key, kind: FailureKind) {
      checkKey(key);
      const r = await dbUpsert(
        TABLE,
        // Only these four: payload and fetched_at are left as they are.
        { key, checked_at: now().toISOString(), ok: false, error: `upstream ${kind}` },
        { onConflict: ["key"] },
        deps,
      );
      if (!r.ok) throw new Error(`live_snapshot write failed (${r.kind})`);
    },
  };
}

function checkKey(key: string): void {
  if (!KEY.test(key)) throw new Error("live_snapshot: bad key");
}
