import "server-only";

/**
 * A tiny Supabase PostgREST client on plain `fetch` (no supabase-js).
 *
 * Server only: it uses SUPABASE_SERVICE_ROLE_KEY, which skips every RLS rule.
 * It must never reach browser code, so it is never NEXT_PUBLIC_.
 *
 * Rules (step 7 brief):
 *   - explicit column lists only, never `select=*`;
 *   - 3 s timeout per call (covers the body too);
 *   - never throws: every helper returns a typed `DbResult`;
 *   - never logs: callers decide what to log, and only the failure `kind`.
 *     Keys and row contents never appear in a result's error either.
 *
 * Keys: the new `sb_secret_…` keys are not JWTs and go only in the `apikey`
 * header (the Supabase gateway fills in Authorization itself). The legacy
 * `service_role` JWT also needs `Authorization: Bearer`.
 * Docs: supabase.com/docs/guides/getting-started/migrating-to-new-api-keys.
 */

export const DB_TIMEOUT_MS = 3000;

export type DbFailureKind = "config" | "timeout" | "network" | "http" | "shape";
export type DbResult<T> = { ok: true; data: T } | { ok: false; kind: DbFailureKind; status?: number };

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;
type Env = Record<string, string | undefined>;

export type DbDeps = {
  fetchImpl?: FetchLike;
  timeoutMs?: number;
  /** Defaults to process.env; tests pass their own. */
  env?: Env;
};

type DbConfig = { restUrl: string; key: string };

/** Postgres identifiers we build into URLs: lower-case, digits, underscore. */
const IDENT = /^[a-z_][a-z0-9_]{0,62}$/;

function readConfig(env: Env = process.env): DbConfig | null {
  const rawUrl = env.SUPABASE_URL?.trim();
  const key = env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!rawUrl || !key) return null;
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }
  const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  if (url.protocol !== "https:" && !(local && url.protocol === "http:")) return null;
  return { restUrl: `${url.origin}/rest/v1`, key };
}

/** False when SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing or unusable. */
export function dbConfigured(env?: Env): boolean {
  return readConfig(env) !== null;
}

function authHeaders(key: string): Record<string, string> {
  const headers: Record<string, string> = { apikey: key };
  // A legacy service_role key is a JWT ("eyJ…"); new sb_secret_ keys are not.
  if (key.startsWith("eyJ")) headers.authorization = `Bearer ${key}`;
  return headers;
}

function badIdent(...names: string[]): boolean {
  return names.some((n) => !IDENT.test(n));
}

async function call<T>(
  path: string,
  init: { method: "GET" | "POST" | "PATCH"; headers?: Record<string, string>; body?: unknown; expectBody: boolean },
  deps: DbDeps,
): Promise<DbResult<T>> {
  const cfg = readConfig(deps.env);
  if (!cfg) return { ok: false, kind: "config" };
  const fetchImpl = deps.fetchImpl ?? fetch;
  const signal = AbortSignal.timeout(deps.timeoutMs ?? DB_TIMEOUT_MS);

  try {
    const res = await fetchImpl(`${cfg.restUrl}${path}`, {
      method: init.method,
      signal,
      headers: {
        accept: "application/json",
        ...(init.body !== undefined ? { "content-type": "application/json" } : {}),
        ...authHeaders(cfg.key),
        ...init.headers,
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
    if (!res.ok) {
      // Never read: PostgREST error bodies can echo values back. Cancel it to
      // free the connection.
      res.body?.cancel().catch(() => {});
      return { ok: false, kind: "http", status: res.status };
    }
    if (!init.expectBody) return { ok: true, data: undefined as T };
    try {
      return { ok: true, data: (await res.json()) as T };
    } catch (err) {
      return { ok: false, kind: isTimeout(err, signal) ? "timeout" : "shape" };
    }
  } catch (err) {
    return { ok: false, kind: isTimeout(err, signal) ? "timeout" : "network" };
  }
}

function isTimeout(err: unknown, signal: AbortSignal): boolean {
  if (signal.aborted) return true;
  return err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
}

/**
 * `GET /rest/v1/<table>?select=a,b&col=eq.value&limit=n`.
 * `eq` values are URL-encoded; table and column names must be plain identifiers.
 * Returns the rows as `unknown[]`: callers validate them (zod).
 */
export async function dbSelect(
  table: string,
  opts: { columns: readonly string[]; eq?: Record<string, string | number>; limit?: number },
  deps: DbDeps = {},
): Promise<DbResult<unknown[]>> {
  const eq = Object.entries(opts.eq ?? {});
  if (opts.columns.length === 0 || badIdent(table, ...opts.columns, ...eq.map(([c]) => c))) {
    return { ok: false, kind: "config" };
  }
  const q = new URLSearchParams({ select: opts.columns.join(",") });
  for (const [col, value] of eq) q.append(col, `eq.${value}`);
  if (opts.limit !== undefined) q.set("limit", String(Math.max(1, Math.floor(opts.limit))));

  const r = await call<unknown>(`/${table}?${q}`, { method: "GET", expectBody: true }, deps);
  if (!r.ok) return r;
  return Array.isArray(r.data) ? { ok: true, data: r.data } : { ok: false, kind: "shape" };
}

/**
 * Insert-or-merge: `POST /rest/v1/<table>?on_conflict=<cols>` with
 * `Prefer: resolution=merge-duplicates,return=minimal`. On conflict only the
 * columns present in the row are updated, so a partial row leaves the others
 * as they were (the live_snapshot failure path depends on this).
 * Several rows must all have the same keys: PostgREST sends one column list
 * for the batch and would set a column missing from one row to null, wiping
 * the very value a partial row is meant to keep. Mixed key sets are refused.
 */
export async function dbUpsert(
  table: string,
  rows: Record<string, unknown> | readonly Record<string, unknown>[],
  opts: { onConflict: readonly string[] },
  deps: DbDeps = {},
): Promise<DbResult<void>> {
  const list = Array.isArray(rows) ? rows : [rows];
  const cols = list.flatMap((r) => Object.keys(r));
  const keySet = (r: Record<string, unknown>) => Object.keys(r).sort().join(",");
  const mixed = list.some((r) => keySet(r) !== keySet(list[0]));
  if (
    list.length === 0 ||
    mixed ||
    opts.onConflict.length === 0 ||
    badIdent(table, ...opts.onConflict, ...cols)
  ) {
    return { ok: false, kind: "config" };
  }
  const q = new URLSearchParams({ on_conflict: opts.onConflict.join(",") });
  return call<void>(
    `/${table}?${q}`,
    {
      method: "POST",
      headers: { prefer: "resolution=merge-duplicates,return=minimal" },
      body: Array.isArray(rows) ? list : rows,
      expectBody: false,
    },
    deps,
  );
}

/** `POST /rest/v1/rpc/<fn>` with named arguments. Returns the raw JSON result. */
export async function dbRpc(
  fn: string,
  args: Record<string, unknown> = {},
  deps: DbDeps = {},
): Promise<DbResult<unknown>> {
  if (badIdent(fn, ...Object.keys(args))) return { ok: false, kind: "config" };
  return call<unknown>(`/rpc/${fn}`, { method: "POST", body: args, expectBody: true }, deps);
}

/**
 * Plain insert: `POST /rest/v1/<table>` with `Prefer: return=minimal`. A
 * duplicate key is an error (HTTP 409), never a merge. Callers that need the
 * new row's id generate it themselves (e.g. `crypto.randomUUID()`), so no
 * row is ever read back.
 */
export async function dbInsert(
  table: string,
  row: Record<string, unknown>,
  deps: DbDeps = {},
): Promise<DbResult<void>> {
  const cols = Object.keys(row);
  if (cols.length === 0 || badIdent(table, ...cols)) return { ok: false, kind: "config" };
  return call<void>(
    `/${table}`,
    { method: "POST", headers: { prefer: "return=minimal" }, body: row, expectBody: false },
    deps,
  );
}

/**
 * Update matching rows: `PATCH /rest/v1/<table>?col=eq.value` with
 * `Prefer: return=minimal`. At least one `eq` filter is required, so a
 * missing filter can never update the whole table. A filter that matches no
 * row is still `ok` (PostgREST answers 204 either way).
 */
export async function dbUpdate(
  table: string,
  values: Record<string, unknown>,
  opts: { eq: Record<string, string | number> },
  deps: DbDeps = {},
): Promise<DbResult<void>> {
  const cols = Object.keys(values);
  const eq = Object.entries(opts.eq);
  if (cols.length === 0 || eq.length === 0 || badIdent(table, ...cols, ...eq.map(([c]) => c))) {
    return { ok: false, kind: "config" };
  }
  const q = new URLSearchParams();
  for (const [col, value] of eq) q.append(col, `eq.${value}`);
  return call<void>(
    `/${table}?${q}`,
    { method: "PATCH", headers: { prefer: "return=minimal" }, body: values, expectBody: false },
    deps,
  );
}
