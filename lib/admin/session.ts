import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { dbRpc, type DbDeps } from "@/lib/db/rest";
import { authConfig } from "./config";
import { isSecure, names } from "./cookies";

/**
 * How each request proves admin (design/m7/ADMIN.md §5).
 *
 * The database decides, every time: `rpc/am_i_admin` with the user's own
 * access token (anon key in apikey + Bearer token), so `private.is_admin()`
 * sees auth.uid() and the live session. proxy.ts is never trusted for this.
 * One round trip per render (React.cache dedupes it within a request) and
 * one per Server Action.
 *
 * Not `"use cache: private"`: after a mutation we want a fresh answer.
 */

export type AdminCheck =
  | { state: "off" }
  /** `ended`: cookies were there but the database said no (see checkAdmin). */
  | { state: "signed-out"; ended?: true }
  | { state: "error"; why: "refresh" | "db" }
  | { state: "admin"; token: string };

type Jar = { get(name: string): { value: string } | undefined };

/** Pure core of the check, for tests: a cookie jar in, an AdminCheck out. */
export async function checkAdmin(
  jar: Jar,
  deps: Pick<DbDeps, "env" | "fetchImpl" | "timeoutMs"> = {},
): Promise<AdminCheck> {
  const env = deps.env ?? process.env;
  if (!authConfig(env)) return { state: "off" };
  const n = names(isSecure(env));
  const at = jar.get(n.at)?.value;
  if (!at) {
    // A refresh token without an access token: the proxy tried to refresh and
    // could not reach Supabase (a revoked one would have been cleared).
    return jar.get(n.rt)?.value ? { state: "error", why: "refresh" } : { state: "signed-out" };
  }
  const r = await dbRpc("am_i_admin", {}, { ...deps, env, as: { token: at } });
  if (r.ok && r.data === true) return { state: "admin", token: at };
  // `false` on a token we issued: the callback only ever sets cookies for the
  // admin, so this is a session that was signed out / revoked (is_admin()
  // checks auth.sessions) or an account removed from private.admin. Either
  // way: signed out, fail-closed. The stale cookies can't be cleared during
  // render; the next sign-in (login route) or a failed refresh clears them.
  if (r.ok) return { state: "signed-out", ended: true };
  if (r.kind === "http" && r.status === 401) return { state: "signed-out" };
  return { state: "error", why: "db" };
}

/** The admin check for this request (render: once, deduped by React.cache). */
export const getAdmin = cache(async (): Promise<AdminCheck> => checkAdmin(await cookies()));

/**
 * For Server Actions: the access token when the caller is admin, else a
 * redirect to /admin (which then shows sign-in or "not allowed").
 */
export async function requireAdmin(): Promise<string> {
  const a = await getAdmin();
  if (a.state !== "admin") redirect("/admin");
  return a.token;
}
