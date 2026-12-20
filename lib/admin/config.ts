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

export function authConfig(env: Env = process.env): AuthConfig | null {
  const rawUrl = env.SUPABASE_URL?.trim();
  const anonKey = env.SUPABASE_ANON_KEY?.trim();
  if (!rawUrl || !anonKey) return null;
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
