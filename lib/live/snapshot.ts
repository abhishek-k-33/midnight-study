import { z } from "zod";

/**
 * The one live-data pattern (PLAN.md key idea 4): fetch upstream → save the
 * last good value → on failure return it as "stale" → if there is none, the UI
 * shows its designed "empty" copy. The UI never sees an error.
 *
 * Pure (no Next, no server-only) so Vitest can drive it with fakes.
 */

/** Why an upstream read failed. Kept for logs only; never shown to visitors. */
export type FailureKind = "timeout" | "http" | "shape" | "network";

export type Fetched<T> = { ok: true; value: T; fetchedAt: string } | { ok: false; kind: FailureKind };

/**
 * Where the last good value lives. `get` returns whatever was stored (or null);
 * the caller validates it, so a corrupt row is treated like a missing one.
 * `put` receives a `Snapshot` ({ value, fetchedAt }). The optional `fail`
 * records a failed check without touching the last good value.
 * Implemented by `memoryStore` below and by the Supabase `live_snapshot`
 * store in lib/db/snapshot-store.ts.
 */
export interface SnapshotStore {
  get(key: string): Promise<unknown>;
  put(key: string, payload: unknown): Promise<void>;
  fail?(key: string, kind: FailureKind): Promise<void>;
}

/** What a snapshot row holds: the value and when it was fetched (ISO). */
export type Snapshot<T> = { value: T; fetchedAt: string };

export type LiveValue<T> =
  | { state: "live"; value: T; fetchedAt: string; checkedAt: string }
  | { state: "stale"; value: T; fetchedAt: string; checkedAt: string; reason: FailureKind }
  | { state: "empty"; checkedAt: string; reason: FailureKind };

/** Keeps nothing: every failure becomes "empty". */
export const noopStore: SnapshotStore = {
  get: async () => null,
  put: async () => {},
};

/**
 * Per-process memory. Survives between requests on one server, not across
 * serverless instances or deploys: a stop-gap until the database store lands.
 */
export function memoryStore(): SnapshotStore {
  const rows = new Map<string, unknown>();
  return {
    get: async (key) => (rows.has(key) ? structuredClone(rows.get(key)) : null),
    put: async (key, payload) => void rows.set(key, structuredClone(payload)),
  };
}

export async function withSnapshot<T>(opts: {
  key: string;
  fetch: () => Promise<Fetched<T>>;
  /** Validates a stored row; a row that fails is ignored. */
  value: z.ZodType<T>;
  store: SnapshotStore;
  now?: () => Date;
  /** Told about failures (never about values). Defaults to console.warn. */
  log?: (msg: string) => void;
}): Promise<LiveValue<T>> {
  const now = opts.now ?? (() => new Date());
  const log = opts.log ?? ((msg) => console.warn(msg));

  const result = await opts.fetch();
  const checkedAt = now().toISOString();

  if (result.ok) {
    const row: Snapshot<T> = { value: result.value, fetchedAt: result.fetchedAt };
    try {
      await opts.store.put(opts.key, row);
    } catch {
      // A failed save must not hide a good live value.
      log(`[live] ${opts.key}: could not save snapshot`);
    }
    return { state: "live", value: result.value, fetchedAt: result.fetchedAt, checkedAt };
  }

  log(`[live] ${opts.key}: upstream ${result.kind}, using last good value if any`);
  // Concurrent, not one after the other: worst case is one store timeout, not two.
  const [failed, read] = await Promise.allSettled([
    (async () => opts.store.fail?.(opts.key, result.kind))(),
    (async () => opts.store.get(opts.key))(),
  ]);
  if (failed.status === "rejected") log(`[live] ${opts.key}: could not record the failed check`);
  if (read.status === "rejected") log(`[live] ${opts.key}: could not read snapshot`);
  const stored: unknown = read.status === "fulfilled" ? read.value : null;
  const row = snapshotSchema(opts.value).safeParse(stored);
  if (row.success) {
    return { state: "stale", ...row.data, checkedAt, reason: result.kind } as LiveValue<T>;
  }
  return { state: "empty", checkedAt, reason: result.kind };
}

function snapshotSchema<T>(value: z.ZodType<T>) {
  return z.object({ value, fetchedAt: z.iso.datetime({ offset: true }) });
}

/**
 * "3h ago" style age of a stale value, from two ISO times (both fixed when the
 * cache entry was filled, so rendering stays deterministic).
 */
export function formatAge(fetchedAt: string, checkedAt: string): string {
  const mins = Math.max(0, Math.floor((Date.parse(checkedAt) - Date.parse(fetchedAt)) / 60_000));
  if (!Number.isFinite(mins)) return "a while ago";
  if (mins < 60) return mins < 1 ? "just now" : `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 48) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}
