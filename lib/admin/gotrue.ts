import { z } from "zod";
import type { AuthConfig } from "./config";

/**
 * The four Supabase Auth (GoTrue) calls /admin needs, on plain fetch
 * (design/m7/ADMIN.md §1, §3). Paths as in supabase/auth-js GoTrueClient:
 *   GET  /auth/v1/authorize?provider=github&redirect_to&code_challenge&code_challenge_method=s256
 *   POST /auth/v1/token?grant_type=pkce            {auth_code, code_verifier}
 *   POST /auth/v1/token?grant_type=refresh_token   {refresh_token}
 *   POST /auth/v1/logout?scope=local               (Bearer access token)
 *
 * Rules, like lib/db/rest.ts: never throws, never logs, 3 s timeout, error
 * bodies are never read, and a failure carries only its kind (and the HTTP
 * status), never a token. Only the anon/publishable key is sent, in `apikey`.
 *
 * No `server-only` import: proxy.ts uses refresh(). Nothing here is secret
 * beyond the tokens passed in, which never leave a result's success branch.
 */

export const AUTH_TIMEOUT_MS = 3000;

export type AuthFailureKind = "timeout" | "network" | "http" | "shape";
export type AuthResult<T> = { ok: true; data: T } | { ok: false; kind: AuthFailureKind; status?: number };

export type Session = { accessToken: string; refreshToken: string; expiresIn: number };

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;
export type AuthDeps = { fetchImpl?: FetchLike; timeoutMs?: number };

/** Only the fields we keep; everything else (user, metadata) is dropped. */
const sessionSchema = z.object({
  access_token: z.string().min(1).max(16384),
  refresh_token: z.string().min(1).max(4096),
  expires_in: z.number().positive().optional(),
});

export function authorizeUrl(cfg: AuthConfig, opts: { redirectTo: string; challenge: string }): string {
  const q = new URLSearchParams({
    provider: "github",
    redirect_to: opts.redirectTo,
    code_challenge: opts.challenge,
    // lower-case, as auth-js getCodeChallengeAndMethod sends it
    code_challenge_method: "s256",
  });
  return `${cfg.url}/auth/v1/authorize?${q}`;
}

export function exchangeCode(
  cfg: AuthConfig,
  code: string,
  verifier: string,
  deps: AuthDeps = {},
): Promise<AuthResult<Session>> {
  return tokenCall(cfg, "pkce", { auth_code: code, code_verifier: verifier }, deps);
}

export function refresh(cfg: AuthConfig, refreshToken: string, deps: AuthDeps = {}): Promise<AuthResult<Session>> {
  return tokenCall(cfg, "refresh_token", { refresh_token: refreshToken }, deps);
}

/** Ends the session on Supabase (`local` = this device; `global` = everywhere). */
export async function logout(
  cfg: AuthConfig,
  accessToken: string,
  scope: "local" | "global" = "local",
  deps: AuthDeps = {},
): Promise<AuthResult<void>> {
  const r = await send(
    `${cfg.url}/auth/v1/logout?scope=${scope}`,
    { apikey: cfg.anonKey, authorization: `Bearer ${accessToken}` },
    undefined,
    deps,
  );
  if (!r.ok) return r;
  r.res.body?.cancel().catch(() => {});
  return { ok: true, data: undefined };
}

async function tokenCall(
  cfg: AuthConfig,
  grant: "pkce" | "refresh_token",
  body: Record<string, string>,
  deps: AuthDeps,
): Promise<AuthResult<Session>> {
  const r = await send(`${cfg.url}/auth/v1/token?grant_type=${grant}`, { apikey: cfg.anonKey }, body, deps);
  if (!r.ok) return r;
  let json: unknown;
  try {
    json = await r.res.json();
  } catch (err) {
    return { ok: false, kind: isTimeout(err, r.signal) ? "timeout" : "shape" };
  }
  const parsed = sessionSchema.safeParse(json);
  if (!parsed.success) return { ok: false, kind: "shape" };
  return {
    ok: true,
    data: {
      accessToken: parsed.data.access_token,
      refreshToken: parsed.data.refresh_token,
      expiresIn: parsed.data.expires_in ?? 3600,
    },
  };
}

type Sent = { ok: true; res: Response; signal: AbortSignal } | { ok: false; kind: AuthFailureKind; status?: number };

async function send(
  url: string,
  headers: Record<string, string>,
  body: unknown,
  deps: AuthDeps,
): Promise<Sent> {
  const fetchImpl = deps.fetchImpl ?? fetch;
  const signal = AbortSignal.timeout(deps.timeoutMs ?? AUTH_TIMEOUT_MS);
  try {
    const res = await fetchImpl(url, {
      method: "POST",
      signal,
      cache: "no-store",
      headers: {
        accept: "application/json",
        ...(body !== undefined ? { "content-type": "application/json" } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      // Never read: auth error bodies can echo input back.
      res.body?.cancel().catch(() => {});
      return { ok: false, kind: "http", status: res.status };
    }
    return { ok: true, res, signal };
  } catch (err) {
    return { ok: false, kind: isTimeout(err, signal) ? "timeout" : "network" };
  }
}

function isTimeout(err: unknown, signal: AbortSignal): boolean {
  if (signal.aborted) return true;
  return err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
}
