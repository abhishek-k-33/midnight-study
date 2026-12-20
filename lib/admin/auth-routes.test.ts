import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { finishLogin, startLogin } from "./auth-routes";
import { authEnv, empty, fakeJwt, json, routes, SB_URL } from "./test-helpers";

const VERIFIER = "a".repeat(112);
const AT = fakeJwt(2_000_000_000);
const session = { access_token: AT, refresh_token: "RT", expires_in: 3600 };
const cb = (qs: string, cookie = `ms_admin_pkce=${VERIFIER}`) =>
  new NextRequest(`http://localhost:3000/admin/auth/callback?${qs}`, { headers: { cookie } });
const loc = (r: Response) => r.headers.get("location");
const sc = (r: Response) => r.headers.getSetCookie().join("\n");
const quiet = { log: () => {} };

describe("startLogin", () => {
  it("sets the verifier cookie (Path=/admin/auth, 600 s) and 303s to authorize", async () => {
    const r = await startLogin(new NextRequest("http://localhost:3000/admin/auth/login"), { env: authEnv });
    expect(r.status).toBe(303);
    const u = new URL(loc(r)!);
    expect(u.origin + u.pathname).toBe(`${SB_URL}/auth/v1/authorize`);
    expect(u.searchParams.get("redirect_to")).toBe("http://localhost:3000/admin/auth/callback");
    expect(u.searchParams.get("code_challenge")).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(sc(r)).toMatch(/^ms_admin_pkce=[0-9a-f]{112}; Path=\/admin\/auth; (Expires=[^;]+; )?Max-Age=600;/);
    expect(sc(r)).toMatch(/HttpOnly/);
  });

  it("clears old session cookies when a new sign-in starts", async () => {
    const r = await startLogin(
      new NextRequest("http://localhost:3000/admin/auth/login", { headers: { cookie: "ms_admin_at=OLD; ms_admin_rt=OLDRT" } }),
      { env: authEnv },
    );
    const cookies = r.headers.getSetCookie();
    expect(cookies.some((c) => /^ms_admin_at=; Path=\/admin;/.test(c) && /Max-Age=0/.test(c))).toBe(true);
    expect(cookies.some((c) => /^ms_admin_rt=; Path=\/admin;/.test(c) && /Max-Age=0/.test(c))).toBe(true);
  });

  it("no config → /admin?e=config", async () => {
    const r = await startLogin(new NextRequest("http://localhost:3000/admin/auth/login"), { env: {} });
    expect(loc(r)).toBe("http://localhost:3000/admin?e=config");
  });
});

describe("finishLogin", () => {
  it("admin: exchange, check, set both cookies, 303 /admin, verifier deleted", async () => {
    const f = routes([
      ["/auth/v1/token?grant_type=pkce", () => json(session)],
      ["/rest/v1/rpc/am_i_admin", () => json(true)],
    ]);
    const r = await finishLogin(cb("code=CODE"), { env: authEnv, fetchImpl: f, ...quiet });
    expect(r.status).toBe(303);
    expect(loc(r)).toBe("http://localhost:3000/admin");
    expect(JSON.parse(String(f.mock.calls[0][1]?.body))).toEqual({ auth_code: "CODE", code_verifier: VERIFIER });
    expect((f.mock.calls[1][1]?.headers as Record<string, string>).authorization).toBe(`Bearer ${AT}`);
    const cookies = sc(r);
    expect(cookies).toMatch(new RegExp(`ms_admin_at=${AT.replace(/\./g, "\\.")}; Path=/admin; (Expires=[^;]+; )?Max-Age=3600; HttpOnly; SameSite=lax`));
    expect(cookies).toMatch(/ms_admin_rt=RT; Path=\/admin; (Expires=[^;]+; )?Max-Age=604800; HttpOnly; SameSite=lax/);
    expect(cookies).toMatch(/ms_admin_pkce=; Path=\/admin\/auth; Max-Age=0/);
  });

  it("not admin: session revoked, no session cookies, e=not-admin", async () => {
    const f = routes([
      ["/auth/v1/token", () => json(session)],
      ["/rest/v1/rpc/am_i_admin", () => json(false)],
      ["/auth/v1/logout?scope=local", () => empty(204)],
    ]);
    const r = await finishLogin(cb("code=CODE"), { env: authEnv, fetchImpl: f, ...quiet });
    expect(loc(r)).toBe("http://localhost:3000/admin?e=not-admin");
    expect(f.mock.calls.some(([u]) => u.includes("/logout?scope=local"))).toBe(true);
    expect(sc(r)).not.toMatch(/ms_admin_(at|rt)=/);
  });

  it("errors map to fixed codes", async () => {
    const never = vi.fn();
    expect(loc(await finishLogin(cb("error=access_denied&error_description=x"), { env: authEnv, fetchImpl: never }))).toBe(
      "http://localhost:3000/admin?e=denied",
    );
    expect(loc(await finishLogin(cb("code=CODE", ""), { env: authEnv, fetchImpl: never }))).toBe(
      "http://localhost:3000/admin?e=expired",
    );
    expect(loc(await finishLogin(cb(""), { env: authEnv, fetchImpl: never }))).toBe("http://localhost:3000/admin?e=expired");
    expect(loc(await finishLogin(cb("code=CODE"), { env: {}, fetchImpl: never }))).toBe("http://localhost:3000/admin?e=config");
    expect(never).not.toHaveBeenCalled();

    const bad = routes([["/auth/v1/token", () => json({}, 400)]]);
    expect(loc(await finishLogin(cb("code=CODE"), { env: authEnv, fetchImpl: bad, ...quiet }))).toBe(
      "http://localhost:3000/admin?e=expired",
    );
    const down = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    expect(loc(await finishLogin(cb("code=CODE"), { env: authEnv, fetchImpl: down, ...quiet }))).toBe(
      "http://localhost:3000/admin?e=network",
    );
  });

  it("token too large: revoked, e=network, no cookies", async () => {
    const f = routes([
      ["/auth/v1/token", () => json({ ...session, access_token: "x".repeat(3801) })],
      ["/auth/v1/logout", () => empty(204)],
    ]);
    const r = await finishLogin(cb("code=CODE"), { env: authEnv, fetchImpl: f, ...quiet });
    expect(loc(r)).toBe("http://localhost:3000/admin?e=network");
    expect(sc(r)).not.toMatch(/ms_admin_at=x/);
  });
});
