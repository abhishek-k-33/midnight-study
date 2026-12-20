import { describe, expect, it, vi } from "vitest";
import { authorizeUrl, exchangeCode, logout, refresh } from "./gotrue";
import { ANON, empty, json, SB_URL, type FetchFn } from "./test-helpers";

const cfg = { url: SB_URL, anonKey: ANON };
const ok = { access_token: "AT_SECRET", refresh_token: "RT_SECRET", expires_in: 3600, user: { id: "u1" } };
const fake = (r: Response | (() => Promise<Response>)) =>
  vi.fn<FetchFn>(async () => (typeof r === "function" ? r() : r));
const hanging = () =>
  vi.fn<FetchFn>(
    (_u, init) =>
      new Promise<Response>((_, reject) => init?.signal?.addEventListener("abort", () => reject(init.signal!.reason))),
  );

describe("gotrue", () => {
  it("authorize URL", () => {
    const u = new URL(authorizeUrl(cfg, { redirectTo: "http://localhost:3000/admin/auth/callback", challenge: "CH" }));
    expect(u.origin + u.pathname).toBe(`${SB_URL}/auth/v1/authorize`);
    expect(u.searchParams.get("provider")).toBe("github");
    expect(u.searchParams.get("redirect_to")).toBe("http://localhost:3000/admin/auth/callback");
    expect(u.searchParams.get("code_challenge")).toBe("CH");
    expect(u.searchParams.get("code_challenge_method")).toBe("s256");
    expect(u.toString()).toContain("redirect_to=http%3A%2F%2Flocalhost");
  });

  it("exchange posts grant_type=pkce with auth_code + code_verifier and apikey", async () => {
    const f = fake(json(ok));
    const r = await exchangeCode(cfg, "CODE", "VERIFIER", { fetchImpl: f });
    expect(r).toEqual({ ok: true, data: { accessToken: "AT_SECRET", refreshToken: "RT_SECRET", expiresIn: 3600 } });
    const [url, init] = f.mock.calls[0];
    expect(url).toBe(`${SB_URL}/auth/v1/token?grant_type=pkce`);
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({ auth_code: "CODE", code_verifier: "VERIFIER" });
    const h = init?.headers as Record<string, string>;
    expect(h.apikey).toBe(ANON);
    expect(h.authorization).toBeUndefined();
  });

  it("refresh posts grant_type=refresh_token", async () => {
    const f = fake(json(ok));
    await refresh(cfg, "RT", { fetchImpl: f });
    const [url, init] = f.mock.calls[0];
    expect(url).toBe(`${SB_URL}/auth/v1/token?grant_type=refresh_token`);
    expect(JSON.parse(String(init?.body))).toEqual({ refresh_token: "RT" });
  });

  it("logout posts /logout?scope=local with Bearer", async () => {
    const f = fake(empty(204));
    expect(await logout(cfg, "AT", "local", { fetchImpl: f })).toEqual({ ok: true, data: undefined });
    const [url, init] = f.mock.calls[0];
    expect(url).toBe(`${SB_URL}/auth/v1/logout?scope=local`);
    expect((init?.headers as Record<string, string>).authorization).toBe("Bearer AT");
    expect((init?.headers as Record<string, string>).apikey).toBe(ANON);
  });

  it("failures: 400 → http, abort → timeout, bad JSON / shape → shape, throw → network", async () => {
    expect(await refresh(cfg, "RT", { fetchImpl: fake(json({ error: "AT_ECHO" }, 400)) })).toEqual({
      ok: false,
      kind: "http",
      status: 400,
    });
    expect(await refresh(cfg, "RT", { fetchImpl: hanging(), timeoutMs: 20 })).toEqual({ ok: false, kind: "timeout" });
    expect(await refresh(cfg, "RT", { fetchImpl: fake(new Response("not json")) })).toEqual({ ok: false, kind: "shape" });
    expect(await refresh(cfg, "RT", { fetchImpl: fake(json({ access_token: "x" })) })).toEqual({
      ok: false,
      kind: "shape",
    });
    const boom = vi.fn<FetchFn>(async () => {
      throw new TypeError("fetch failed");
    });
    expect(await logout(cfg, "AT", "local", { fetchImpl: boom })).toEqual({ ok: false, kind: "network" });
  });

  it("failure results never contain tokens", async () => {
    const r = await exchangeCode(cfg, "CODE", "VERIFIER", { fetchImpl: fake(json(ok, 401)) });
    expect(JSON.stringify(r)).not.toMatch(/SECRET|CODE|VERIFIER/);
  });
});
