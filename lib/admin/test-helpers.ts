import { vi } from "vitest";

/** Test-only helpers (not imported by app code). */

export const SB_URL = "https://abcd1234.supabase.co";
export const ANON = "sb_publishable_TEST_ONLY";
export const SERVICE = "sb_secret_TEST_ONLY";
export const authEnv = { SUPABASE_URL: SB_URL, SUPABASE_ANON_KEY: ANON };
export const fullEnv = { ...authEnv, SUPABASE_SERVICE_ROLE_KEY: SERVICE };

/** An unsigned JWT-shaped token with the given exp (seconds). */
export function fakeJwt(exp: number, extra: Record<string, unknown> = {}): string {
  const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
  return `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ exp, sub: "u1", ...extra })}.sig`;
}

export type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;

/** A fake fetch that answers by URL substring, in order of the routes. */
export function routes(table: Array<[match: string, answer: (init?: RequestInit) => Response | Promise<Response>]>) {
  return vi.fn<FetchFn>(async (url, init) => {
    for (const [m, a] of table) if (url.includes(m)) return a(init);
    throw new Error(`unexpected fetch ${url}`);
  });
}

export const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
export const empty = (status = 204) => new Response(null, { status });
