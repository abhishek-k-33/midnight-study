/**
 * Supabase Auth settings for /admin (design/m7/ADMIN.md §2, §11).
 *
 * Needs SUPABASE_URL and SUPABASE_ANON_KEY (the anon or `sb_publishable_`
 * key). Both are server-only env vars, never NEXT_PUBLIC_. When either is
 * missing (previews, local without env) admin is "off".
 *
 * No `server-only` import: proxy.ts uses it too. It holds no secret itself;
 * it only reads env vars on the server.
 */

type Env = Record<string, string | undefined>;

export type AuthConfig = {
  /** Project origin, e.g. https://abcd.supabase.co (no trailing slash). */
  url: string;
  anonKey: string;
};

/**
 * True when the "anon" key is really a secret key: a new `sb_secret_` key,
 * the same value as SUPABASE_SERVICE_ROLE_KEY, or a legacy JWT whose role is
 * service_role. Such a key would skip RLS for every "user" call, so admin is
 * treated as not configured instead. (lib/db/rest.ts has the same check.)
 */
export function isSecretKey(key: string, env: Env = process.env): boolean {
  if (key.startsWith("sb_secret_")) return true;
  const service = env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (service && key === service) return true;
  return jwtRole(key) === "service_role";
}

function jwtRole(key: string): string | null {
  const part = key.split(".")[1];
  if (!key.startsWith("eyJ") || !part) return null;
  try {
    const b64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const role = (JSON.parse(atob(b64.padEnd(Math.ceil(b64.length / 4) * 4, "="))) as { role?: unknown }).role;
    return typeof role === "string" ? role : null;
  } catch {
    return null;
  }
}

export function authConfig(env: Env = process.env): AuthConfig | null {
  const rawUrl = env.SUPABASE_URL?.trim();
  const anonKey = env.SUPABASE_ANON_KEY?.trim();
  if (!rawUrl || !anonKey || isSecretKey(anonKey, env)) return null;
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }
  // Same rule as lib/db/rest.ts: https, or http only for a local Supabase.
  const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  if (url.protocol !== "https:" && !(local && url.protocol === "http:")) return null;
  return { url: url.origin, anonKey };
}
