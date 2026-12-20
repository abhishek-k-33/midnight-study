import { NextResponse, type NextRequest } from "next/server";
import { authConfig } from "./config";
import {
  atMaxAge,
  expiredCookieOptions,
  isSecure,
  jwtExp,
  names,
  RT_MAX_AGE,
  SESSION_PATH,
  sessionCookieOptions,
  tokenFits,
} from "./cookies";
import { logout, refresh, type AuthDeps } from "./gotrue";

/**
 * The /admin branch of proxy.ts (design/m7/ADMIN.md §4 "adminProxy").
 *
 * It does two things and never decides who is admin (every render and every
 * Server Action asks the database itself, lib/admin/session.ts):
 *   1. adds noindex / anti-framing / no-store headers to every /admin response;
 *   2. refreshes an access token that is missing or expires within 2 minutes,
 *      using the refresh-token cookie, so the page sees a fresh token in this
 *      very request (request cookies updated, docs: proxy.md "Setting
 *      Headers", "Using Cookies") and the browser gets the new cookies.
 * /admin/auth/* (login, callback) is never refreshed.
 *
 * Refresh outcomes: ok → both cookies replaced; http 400/401 (revoked or
 * reused token) → both cookies cleared, the page shows sign-in; anything else
 * (timeout, network, 5xx) → unchanged, the page says "Couldn't refresh".
 */

export const ADMIN_HEADERS: Readonly<Record<string, string>> = {
  "X-Robots-Tag": "noindex, nofollow",
  "Content-Security-Policy": "frame-ancestors 'none'",
  "Referrer-Policy": "no-referrer",
  "Cache-Control": "private, no-store",
};

/** Refresh when the access token has less than this many seconds left. */
export const REFRESH_WINDOW_S = 120;

export type AdminProxyDeps = AuthDeps & {
  env?: Record<string, string | undefined>;
  /** Milliseconds since the epoch. */
  now?: () => number;
  log?: (m: string) => void;
};

export function isAdminPath(pathname: string): boolean {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

function isAuthPath(pathname: string): boolean {
  return pathname === "/admin/auth" || pathname.startsWith("/admin/auth/");
}

function withHeaders(res: NextResponse): NextResponse {
  for (const [k, v] of Object.entries(ADMIN_HEADERS)) res.headers.set(k, v);
  return res;
}

export async function adminProxy(request: NextRequest, deps: AdminProxyDeps = {}): Promise<NextResponse> {
  const env = deps.env ?? process.env;
  const log = deps.log ?? ((m: string) => console.warn(m));
  const pass = () => withHeaders(NextResponse.next());

  if (isAuthPath(request.nextUrl.pathname)) return pass();
  const cfg = authConfig(env);
  if (!cfg) return pass();

  const secure = isSecure(env);
  const n = names(secure);
  const rt = request.cookies.get(n.rt)?.value;
  if (!rt) return pass();
  const at = request.cookies.get(n.at)?.value;
  const exp = jwtExp(at);
  const nowS = (deps.now?.() ?? Date.now()) / 1000;
  if (at && exp !== null && exp - nowS >= REFRESH_WINDOW_S) return pass();

  const r = await refresh(cfg, rt, deps);

  if (r.ok && tokenFits(r.data.accessToken)) {
    request.cookies.set(n.at, r.data.accessToken);
    request.cookies.set(n.rt, r.data.refreshToken);
    const res = NextResponse.next({ request: { headers: request.headers } });
    res.cookies.set(n.at, r.data.accessToken, sessionCookieOptions(secure, atMaxAge(r.data.expiresIn)));
    res.cookies.set(n.rt, r.data.refreshToken, sessionCookieOptions(secure, RT_MAX_AGE));
    return withHeaders(res);
  }

  if (r.ok || (r.kind === "http" && (r.status === 400 || r.status === 401))) {
    // Revoked, reused or (r.ok) too big for a cookie: drop the session.
    if (r.ok) {
      log("[admin] refresh: token too large for a cookie");
      // End the new session at Supabase too (as the callback does); errors ignored.
      await logout(cfg, r.data.accessToken, "local", deps);
    }
    request.cookies.delete(n.at);
    request.cookies.delete(n.rt);
    const res = NextResponse.next({ request: { headers: request.headers } });
    res.cookies.set(n.at, "", expiredCookieOptions(secure, SESSION_PATH));
    res.cookies.set(n.rt, "", expiredCookieOptions(secure, SESSION_PATH));
    return withHeaders(res);
  }

  log(`[admin] refresh: ${r.kind}${r.status ? ` ${r.status}` : ""}`);
  return pass();
}
