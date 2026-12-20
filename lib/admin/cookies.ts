/**
 * Admin session cookies (design/m7/ADMIN.md §4). Pure: no Next imports.
 *
 * | name (Vercel / local)                 | Path        | Max-Age            |
 * | __Secure-ms_admin_at / ms_admin_at    | /admin      | expires_in (3600)  |
 * | __Secure-ms_admin_rt / ms_admin_rt    | /admin      | 7 days, rolling    |
 * | __Secure-ms_admin_pkce/ ms_admin_pkce | /admin/auth | 600 s              |
 * All HttpOnly, SameSite=Lax. `Secure` and the `__Secure-` prefix on Vercel
 * and in any production build (`next start` included: browsers treat
 * http://localhost as secure, so it still works there). `next dev` uses the
 * plain names. ADMIN_COOKIE_SECURE=1 / 0 overrides both rules (e.g. 0 for
 * `next start` reached over plain http on a LAN address).
 * The rule comes from env only (isSecure), and proxy, routes, render and
 * actions all call it, so the writer and the reader always agree.
 * (`__Host-` is not possible: it forces Path=/.)
 */

type Env = Record<string, string | undefined>;

export const SESSION_PATH = "/admin";
export const PKCE_PATH = "/admin/auth";
export const RT_MAX_AGE = 7 * 24 * 60 * 60;
export const PKCE_MAX_AGE = 600;
/** Used when Supabase does not say (it says expires_in = 3600 by default). */
export const DEFAULT_AT_MAX_AGE = 3600;
/** Browsers drop a cookie over 4 KB silently; refuse a token above this. */
export const MAX_TOKEN_BYTES = 3800;

export type CookieNames = { at: string; rt: string; pkce: string };

export type CookieOptions = {
  httpOnly: true;
  secure: boolean;
  sameSite: "lax";
  path: string;
  maxAge: number;
};

export function isSecure(env: Env = process.env): boolean {
  const override = env.ADMIN_COOKIE_SECURE?.trim();
  if (override === "1") return true;
  if (override === "0") return false;
  return env.VERCEL === "1" || env.NODE_ENV === "production";
}

export function names(secure: boolean): CookieNames {
  const p = secure ? "__Secure-" : "";
  return { at: `${p}ms_admin_at`, rt: `${p}ms_admin_rt`, pkce: `${p}ms_admin_pkce` };
}

export function sessionCookieOptions(secure: boolean, maxAge: number): CookieOptions {
  return { httpOnly: true, secure, sameSite: "lax", path: SESSION_PATH, maxAge: Math.max(0, Math.floor(maxAge)) };
}

export function pkceCookieOptions(secure: boolean): CookieOptions {
  return { httpOnly: true, secure, sameSite: "lax", path: PKCE_PATH, maxAge: PKCE_MAX_AGE };
}

/** Options that delete a cookie (same name, path and flags, Max-Age=0). */
export function expiredCookieOptions(secure: boolean, path: string): CookieOptions {
  return { httpOnly: true, secure, sameSite: "lax", path, maxAge: 0 };
}

/** Access-token cookie lifetime from Supabase's expires_in (sane bounds). */
export function atMaxAge(expiresIn: number): number {
  if (!Number.isFinite(expiresIn) || expiresIn <= 0) return DEFAULT_AT_MAX_AGE;
  return Math.min(Math.floor(expiresIn), 24 * 60 * 60);
}

/** True when a token fits in a cookie (UTF-8 bytes; JWTs are ASCII). */
export function tokenFits(token: string): boolean {
  return new TextEncoder().encode(token).length <= MAX_TOKEN_BYTES;
}

/**
 * The `exp` claim of a JWT, in seconds since the epoch, or null when the token
 * is malformed. The signature is NOT checked: this is only for timing the
 * refresh. Supabase checks the signature on every real call.
 */
export function jwtExp(token: string | undefined): number | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3 || !parts[1]) return null;
  try {
    const b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = JSON.parse(atob(b64.padEnd(Math.ceil(b64.length / 4) * 4, "=")));
    const exp = json && typeof json === "object" ? (json as { exp?: unknown }).exp : undefined;
    return typeof exp === "number" && Number.isFinite(exp) ? exp : null;
  } catch {
    return null;
  }
}
