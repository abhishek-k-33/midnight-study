import "server-only";

/**
 * A tiny Supabase PostgREST client on plain `fetch` (no supabase-js).
 *
 * Server only: it uses SUPABASE_SERVICE_ROLE_KEY, which skips every RLS rule.
 * It must never reach browser code, so it is never NEXT_PUBLIC_.
 *
 * User mode (`deps.as = { token }`, step 7 admin): the call is made as the
 * signed-in user instead. The anon/publishable key (SUPABASE_ANON_KEY) goes in
 * `apikey` and the user's access token in `Authorization: Bearer`, so RLS
 * applies (design/m7/ADMIN.md §7). The service key is never sent then.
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
  /**
   * User mode: call as this signed-in user (anon key in `apikey`, the user's
   * access token as Bearer), so RLS applies. Omit for the service role.
   */
  as?: { token: string };
};

type DbConfig = { restUrl: string; key: string; userToken?: string };

/** Postgres identifiers we build into URLs: lower-case, digits, underscore. */
const IDENT = /^[a-z_][a-z0-9_]{0,62}$/;

function readConfig(env: Env = process.env, as?: { token: string }): DbConfig | null {
  const rawUrl = env.SUPABASE_URL?.trim();
  // User mode needs the anon/publishable key and a token; service mode the service key.
  const key = (as ? env.SUPABASE_ANON_KEY : env.SUPABASE_SERVICE_ROLE_KEY)?.trim();
  const userToken = as?.token.trim();
  if (!rawUrl || !key || (as && !userToken)) return null;
  // User mode must never run with a secret key: it would skip RLS.
  if (as && isSecretKey(key, env)) return null;
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }
  const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  if (url.protocol !== "https:" && !(local && url.protocol === "http:")) return null;
  return { restUrl: `${url.origin}/rest/v1`, key, ...(as ? { userToken } : {}) };
}

/**
 * A "publishable" key that is really a secret one: `sb_secret_…`, equal to
 * SUPABASE_SERVICE_ROLE_KEY, or a legacy JWT with role service_role.
 * (Same rule as isSecretKey in lib/admin/config.ts.)
 */
function isSecretKey(key: string, env: Env): boolean {
  if (key.startsWith("sb_secret_")) return true;
  const service = env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (service && key === service) return true;
  const part = key.split(".")[1];
  if (!key.startsWith("eyJ") || !part) return false;
  try {
    const b64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(b64.padEnd(Math.ceil(b64.length / 4) * 4, "="))) as { role?: unknown };
    return payload.role === "service_role";
  } catch {
    return false;
  }
}

/** False when SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing or unusable. */
export function dbConfigured(env?: Env): boolean {
  return readConfig(env) !== null;
}

function authHeaders(key: string, userToken?: string): Record<string, string> {
  // User mode: the anon/publishable key only identifies the project; the
  // user's JWT decides the role (authenticated) and auth.uid() for RLS.
  if (userToken !== undefined) return { apikey: key, authorization: `Bearer ${userToken}` };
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
  const cfg = readConfig(deps.env, deps.as);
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
        ...authHeaders(cfg.key, cfg.userToken),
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

/** PostgREST row filter: `[column, operator, value]`. `is` takes only null. */
export type DbFilter =
  | [column: string, op: "eq" | "neq" | "lt", value: string | number]
  | [column: string, op: "is", value: null];
export type DbOrder = { column: string; dir: "asc" | "desc" };
/**
 * Keyset ("seek") paging: rows strictly after `after` in `dir` order over
 * those columns, e.g. after [[created_at, t], [id, u]] desc →
 * `or=(created_at.lt."t",and(created_at.eq."t",id.lt."u"))`. Ties on the
 * first column are not skipped. Pair it with the same multi-column `order`.
 */
export type DbKeyset = { after: readonly (readonly [column: string, value: string | number])[]; dir: "asc" | "desc" };

/** A value for a PostgREST logic tree, double-quoted; null when it can't be quoted safely. */
function quoted(value: string | number): string | null {
  if (typeof value === "number") return Number.isFinite(value) ? `"${value}"` : null;
  return /["\\]/.test(value) ? null : `"${value}"`;
}

function keysetFilter(k: DbKeyset): string | null {
  if (k.after.length === 0 || (k.dir !== "asc" && k.dir !== "desc")) return null;
  const op = k.dir === "desc" ? "lt" : "gt";
  const parts: string[] = [];
  for (let i = 0; i < k.after.length; i++) {
    const conds: string[] = [];
    for (let j = 0; j <= i; j++) {
      const [col, value] = k.after[j];
      const q = quoted(value);
      if (badIdent(col) || q === null) return null;
      conds.push(`${col}.${j === i ? op : "eq"}.${q}`);
    }
    parts.push(conds.length === 1 ? conds[0] : `and(${conds.join(",")})`);
  }
  return `(${parts.join(",")})`;
}

/** Appends filters to `q`; false when one is malformed (bad identifier or operator). */
function addFilters(q: URLSearchParams, filters: readonly DbFilter[]): boolean {
  for (const [col, op, value] of filters) {
    if (badIdent(col)) return false;
    if (op === "is") {
      if (value !== null) return false;
      q.append(col, "is.null");
    } else if (op === "eq" || op === "neq" || op === "lt") {
      if (typeof value !== "string" && typeof value !== "number") return false;
      if (typeof value === "number" && !Number.isFinite(value)) return false;
      q.append(col, `${op}.${value}`);
    } else {
      return false;
    }
  }
  return true;
}

/**
 * `GET /rest/v1/<table>?select=a,b&col=eq.value&order=col.desc&limit=n`.
 * `eq` and `filters` values are URL-encoded; table and column names must be
 * plain identifiers. Returns the rows as `unknown[]`: callers validate them (zod).
 */
export async function dbSelect(
  table: string,
  opts: {
    columns: readonly string[];
    eq?: Record<string, string | number>;
    filters?: readonly DbFilter[];
    /** One column, or several (`order=a.desc,b.desc`). */
    order?: DbOrder | readonly DbOrder[];
    keyset?: DbKeyset;
    limit?: number;
  },
  deps: DbDeps = {},
): Promise<DbResult<unknown[]>> {
  const eq = Object.entries(opts.eq ?? {});
  const order: readonly DbOrder[] = opts.order === undefined ? [] : "column" in opts.order ? [opts.order] : opts.order;
  if (
    opts.columns.length === 0 ||
    badIdent(table, ...opts.columns, ...eq.map(([c]) => c)) ||
    order.some((o) => badIdent(o.column) || (o.dir !== "asc" && o.dir !== "desc"))
  ) {
    return { ok: false, kind: "config" };
  }
  const q = new URLSearchParams({ select: opts.columns.join(",") });
  for (const [col, value] of eq) q.append(col, `eq.${value}`);
  if (!addFilters(q, opts.filters ?? [])) return { ok: false, kind: "config" };
  if (opts.keyset) {
    const or = keysetFilter(opts.keyset);
    if (or === null) return { ok: false, kind: "config" };
    q.append("or", or);
  }
  if (order.length > 0) q.set("order", order.map((o) => `${o.column}.${o.dir}`).join(","));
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
 * duplicate key is an error (HTTP 409), never a merge: use `dbUpsert` for
 * that. Callers that need the new row's id generate it themselves (e.g.
 * `crypto.randomUUID()`), so no row is ever read back.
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

type UpdateWhere = {
  /** `col=eq.value` conditions (values URL-encoded). */
  eq?: Record<string, string | number>;
  /** More conditions (see DbFilter). */
  filters?: readonly DbFilter[];
};

/**
 * Update matching rows: `PATCH /rest/v1/<table>?<conditions>`. `eq` and
 * `filters` together must give at least one condition, so a missing filter
 * can never update the whole table. Only the columns in `values` change.
 *
 * - With `returning`: `&select=<cols>` + `Prefer: return=representation`;
 *   resolves to the updated rows, so "0 rows" can be detected (RLS hides a
 *   row the caller may not change instead of failing).
 * - Without: `Prefer: return=minimal`, the body is not read, and a filter
 *   that matches no row is still `ok` (PostgREST answers 204 either way).
 */
export function dbUpdate(
  table: string,
  values: Record<string, unknown>,
  opts: UpdateWhere & { returning: readonly string[] },
  deps?: DbDeps,
): Promise<DbResult<unknown[]>>;
export function dbUpdate(
  table: string,
  values: Record<string, unknown>,
  opts: UpdateWhere & { returning?: undefined },
  deps?: DbDeps,
): Promise<DbResult<void>>;
export async function dbUpdate(
  table: string,
  values: Record<string, unknown>,
  opts: UpdateWhere & { returning?: readonly string[] },
  deps: DbDeps = {},
): Promise<DbResult<unknown[]> | DbResult<void>> {
  const cols = Object.keys(values);
  const eq = Object.entries(opts.eq ?? {});
  const filters = opts.filters ?? [];
  const returning = opts.returning;
  if (
    cols.length === 0 ||
    eq.length + filters.length === 0 ||
    (returning !== undefined && returning.length === 0) ||
    badIdent(table, ...cols, ...eq.map(([c]) => c), ...(returning ?? []))
  ) {
    return { ok: false, kind: "config" };
  }
  const q = new URLSearchParams();
  for (const [col, value] of eq) q.append(col, `eq.${value}`);
  if (!addFilters(q, filters)) return { ok: false, kind: "config" };

  if (returning === undefined) {
    return call<void>(
      `/${table}?${q}`,
      { method: "PATCH", headers: { prefer: "return=minimal" }, body: values, expectBody: false },
      deps,
    );
  }
  q.set("select", returning.join(","));
  const r = await call<unknown>(
    `/${table}?${q}`,
    { method: "PATCH", headers: { prefer: "return=representation" }, body: values, expectBody: true },
    deps,
  );
  if (!r.ok) return r;
  return Array.isArray(r.data) ? { ok: true, data: r.data } : { ok: false, kind: "shape" };
}
