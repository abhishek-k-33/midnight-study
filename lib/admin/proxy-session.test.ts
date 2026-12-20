import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { ADMIN_HEADERS, adminProxy, isAdminPath } from "./proxy-session";
import { authEnv, fakeJwt, json, type FetchFn } from "./test-helpers";

const NOW = 1_800_000_000_000; // ms
const nowS = NOW / 1000;
const req = (path: string, cookies: Record<string, string> = {}) =>
  new NextRequest(`http://localhost:3000${path}`, {
    headers: { cookie: Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join("; ") },
  });
const newSession = { access_token: fakeJwt(nowS + 3600), refresh_token: "RT2", expires_in: 3600 };
const setCookies = (res: Response) => res.headers.getSetCookie();
const run = (r: NextRequest, fetchImpl: FetchFn, env: Record<string, string> = authEnv) =>
  adminProxy(r, { env, fetchImpl, now: () => NOW, log: () => {} });
const never = () => vi.fn<FetchFn>(async () => { throw new Error("no fetch expected"); });

function expectHeaders(res: Response) {
  for (const [k, v] of Object.entries(ADMIN_HEADERS)) expect(res.headers.get(k)).toBe(v);
}

describe("adminProxy", () => {
  it("matches /admin paths only", () => {
    expect(isAdminPath("/admin")).toBe(true);
    expect(isAdminPath("/admin/auth/login")).toBe(true);
    expect(isAdminPath("/administrator")).toBe(false);
    expect(isAdminPath("/work/admin")).toBe(false);
  });

  it("no cookies: passes through with the four headers, no fetch", async () => {
    const f = never();
    const res = await run(req("/admin"), f);
    expectHeaders(res);
    expect(f).not.toHaveBeenCalled();
    expect(setCookies(res)).toEqual([]);
    expect(res.headers.get("x-middleware-next")).toBe("1");
  });

  it("fresh token: no fetch", async () => {
    const f = never();
    const res = await run(req("/admin", { ms_admin_at: fakeJwt(nowS + 3000), ms_admin_rt: "RT" }), f);
    expect(f).not.toHaveBeenCalled();
    expectHeaders(res);
  });

  it("near expiry: one refresh, both Set-Cookies, request cookie updated", async () => {
    const f = vi.fn<FetchFn>(async () => json(newSession));
    const res = await run(req("/admin", { ms_admin_at: fakeJwt(nowS + 60), ms_admin_rt: "RT" }), f);
    expect(f).toHaveBeenCalledTimes(1);
    expect(JSON.parse(String(f.mock.calls[0][1]?.body))).toEqual({ refresh_token: "RT" });
    const sc = setCookies(res).join("\n");
    expect(sc).toContain(`ms_admin_at=${newSession.access_token}`);
    expect(sc).toContain("ms_admin_rt=RT2");
    expect(sc).toMatch(/Path=\/admin/);
    expect(sc).toMatch(/HttpOnly/);
    expect(sc).toMatch(/SameSite=lax/i);
    expect(sc).not.toMatch(/Secure/);
    // the render of this same request sees the new token
    expect(res.headers.get("x-middleware-request-cookie")).toContain(`ms_admin_at=${newSession.access_token}`);
    expectHeaders(res);
  });

  it("missing access token with a refresh token: refreshes; Secure names on Vercel", async () => {
    const f = vi.fn<FetchFn>(async () => json(newSession));
    const res = await run(req("/admin", { "__Secure-ms_admin_rt": "RT" }), f, { ...authEnv, VERCEL: "1" });
    expect(f).toHaveBeenCalledTimes(1);
    const sc = setCookies(res).join("\n");
    expect(sc).toContain("__Secure-ms_admin_at=");
    expect(sc).toMatch(/Secure/);
  });

  it("400: both cookies cleared on response and request", async () => {
    const f = vi.fn<FetchFn>(async () => json({}, 400));
    const res = await run(req("/admin", { ms_admin_at: fakeJwt(nowS - 10), ms_admin_rt: "RT" }), f);
    const sc = setCookies(res);
    expect(sc.some((c) => c.startsWith("ms_admin_at=;") && /Max-Age=0/.test(c))).toBe(true);
    expect(sc.some((c) => c.startsWith("ms_admin_rt=;") && /Max-Age=0/.test(c))).toBe(true);
    expect(res.headers.get("x-middleware-request-cookie") ?? "").not.toContain("ms_admin_rt=RT");
    expectHeaders(res);
  });

  it("oversized new token: the new session is revoked, then both cookies cleared", async () => {
    const big = { ...newSession, access_token: "x".repeat(3801) };
    const f = vi.fn<FetchFn>(async (url) => (url.includes("/logout") ? new Response(null, { status: 204 }) : json(big)));
    const res = await run(req("/admin", { ms_admin_at: fakeJwt(nowS - 10), ms_admin_rt: "RT" }), f);
    expect(f).toHaveBeenCalledTimes(2);
    const [logoutUrl, init] = f.mock.calls[1];
    expect(logoutUrl).toContain("/auth/v1/logout?scope=local");
    expect((init?.headers as Record<string, string>).authorization).toBe(`Bearer ${big.access_token}`);
    expect(setCookies(res).every((c) => /Max-Age=0/.test(c))).toBe(true);
  });

  it("network error or 500: unchanged", async () => {
    for (const f of [
      vi.fn<FetchFn>(async () => { throw new TypeError("fetch failed"); }),
      vi.fn<FetchFn>(async () => json({}, 500)),
    ]) {
      const res = await run(req("/admin", { ms_admin_at: fakeJwt(nowS - 10), ms_admin_rt: "RT" }), f);
      expect(setCookies(res)).toEqual([]);
      expect(res.headers.get("x-middleware-request-cookie")).toBeNull();
      expectHeaders(res);
    }
  });

  it("/admin/auth/*: never refreshed, headers still set", async () => {
    const f = never();
    const res = await run(req("/admin/auth/callback", { ms_admin_rt: "RT" }), f);
    expect(f).not.toHaveBeenCalled();
    expectHeaders(res);
  });

  it("admin off (no env): passes through with headers", async () => {
    const f = never();
    const res = await run(req("/admin", { ms_admin_rt: "RT" }), f, {});
    expect(f).not.toHaveBeenCalled();
    expectHeaders(res);
  });
});
