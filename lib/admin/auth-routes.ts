import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { dbRpc, type DbDeps } from "@/lib/db/rest";
import { authConfig } from "./config";
import {
  atMaxAge,
  expiredCookieOptions,
  isSecure,
  names,
  PKCE_PATH,
  pkceCookieOptions,
  RT_MAX_AGE,
  SESSION_PATH,
  sessionCookieOptions,
  tokenFits,
} from "./cookies";
import type { SignInError } from "./copy";
import { authorizeUrl, exchangeCode, logout, type AuthDeps } from "./gotrue";
import { challengeOf, newVerifier, VERIFIER_RE } from "./pkce";

/**
 * The login and callback route handlers' logic (design/m7/ADMIN.md §3), kept
 * here so tests can drive it with a fake fetch and env. Every answer is a 303
 * (the browser follows it with a GET). Redirect targets are fixed paths on
 * this origin: there is no `next=` parameter, so no open redirect.
 */

export type RouteDeps = AuthDeps & Pick<DbDeps, "env"> & { log?: (m: string) => void };

const CALLBACK_PATH = "/admin/auth/callback";

function back(request: NextRequest, e?: SignInError): NextResponse {
  const url = new URL(e ? `/admin?e=${e}` : "/admin", request.nextUrl.origin);
  return NextResponse.redirect(url, 303);
}

/** GET /admin/auth/login: new PKCE verifier in a cookie, then off to Supabase. */
export async function startLogin(request: NextRequest, deps: RouteDeps = {}): Promise<NextResponse> {
  const env = deps.env ?? process.env;
  const cfg = authConfig(env);
  if (!cfg) return back(request, "config");
  const secure = isSecure(env);
  const verifier = newVerifier();
  const challenge = await challengeOf(verifier);
  // The origin of this request; Supabase only redirects to allow-listed URLs,
  // so a spoofed Host header cannot send the code anywhere else.
  const redirectTo = new URL(CALLBACK_PATH, request.nextUrl.origin).toString();
  const res = NextResponse.redirect(authorizeUrl(cfg, { redirectTo, challenge }), 303);
  const n = names(secure);
  res.cookies.set(n.pkce, verifier, pkceCookieOptions(secure));
  // A new sign-in starts clean: drop any old (e.g. revoked) session cookies.
  if (request.cookies.has(n.at)) res.cookies.set(n.at, "", expiredCookieOptions(secure, SESSION_PATH));
  if (request.cookies.has(n.rt)) res.cookies.set(n.rt, "", expiredCookieOptions(secure, SESSION_PATH));
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}

/**
 * GET /admin/auth/callback: exchange the code (bound to our verifier cookie),
 * ask the database whether this user is admin, and only then set the session
 * cookies. A non-admin's session is revoked at once and gets no cookies.
 */
export async function finishLogin(request: NextRequest, deps: RouteDeps = {}): Promise<NextResponse> {
  const env = deps.env ?? process.env;
  const log = deps.log ?? ((m: string) => console.warn(m));
  const secure = isSecure(env);
  const n = names(secure);

  const done = (e?: SignInError) => {
    const res = back(request, e);
    // The verifier works once: always delete it.
    res.cookies.set(n.pkce, "", expiredCookieOptions(secure, PKCE_PATH));
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  };

  const cfg = authConfig(env);
  if (!cfg) return done("config");

  const sp = request.nextUrl.searchParams;
  const error = sp.get("error");
  if (error) return done(error === "access_denied" ? "denied" : "expired");

  const verifier = request.cookies.get(n.pkce)?.value;
  const code = sp.get("code");
  if (!verifier || !VERIFIER_RE.test(verifier) || !code || code.length > 512) return done("expired");

  const ex = await exchangeCode(cfg, code, verifier, deps);
  if (!ex.ok) {
    log(`[admin] code exchange: ${ex.kind}${ex.status ? ` ${ex.status}` : ""}`);
    return done(ex.kind === "timeout" || ex.kind === "network" ? "network" : "expired");
  }
  const session = ex.data;
  const revoke = () => logout(cfg, session.accessToken, "local", deps);

  if (!tokenFits(session.accessToken) || !tokenFits(session.refreshToken)) {
    log("[admin] sign-in: token too large for a cookie");
    await revoke();
    return done("network");
  }

  const admin = await dbRpc("am_i_admin", {}, { env, fetchImpl: deps.fetchImpl, as: { token: session.accessToken } });
  if (!admin.ok) {
    log(`[admin] admin check: ${admin.kind}${admin.status ? ` ${admin.status}` : ""}`);
    await revoke();
    return done("network");
  }
  if (admin.data !== true) {
    await revoke();
    return done("not-admin");
  }

  const res = done();
  res.cookies.set(n.at, session.accessToken, sessionCookieOptions(secure, atMaxAge(session.expiresIn)));
  res.cookies.set(n.rt, session.refreshToken, sessionCookieOptions(secure, RT_MAX_AGE));
  return res;
}
