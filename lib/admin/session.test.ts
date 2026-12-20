import { describe, expect, it, vi } from "vitest";
import { authEnv, json, routes, SB_URL, ANON } from "./test-helpers";

vi.mock("next/headers", () => ({ cookies: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
const { checkAdmin } = await import("./session");

const jar = (c: Record<string, string>) => ({
  get: (n: string) => (n in c ? { value: c[n] } : undefined),
});
const rpc = (answer: () => Response) => routes([["/rest/v1/rpc/am_i_admin", answer]]);

describe("checkAdmin (getAdmin's core)", () => {
  it("true → admin, with the user token sent as Bearer and the anon key", async () => {
    const f = rpc(() => json(true));
    expect(await checkAdmin(jar({ ms_admin_at: "AT" }), { env: authEnv, fetchImpl: f })).toEqual({
      state: "admin",
      token: "AT",
    });
    const [url, init] = f.mock.calls[0];
    expect(url).toBe(`${SB_URL}/rest/v1/rpc/am_i_admin`);
    const h = init?.headers as Record<string, string>;
    expect(h.apikey).toBe(ANON);
    expect(h.authorization).toBe("Bearer AT");
  });

  it("false → signed-out (session ended, fail-closed); 401 → signed-out; 500/network → error db", async () => {
    const at = jar({ ms_admin_at: "AT" });
    expect(await checkAdmin(at, { env: authEnv, fetchImpl: rpc(() => json(false)) })).toEqual({
      state: "signed-out",
      ended: true,
    });
    // anything but a literal true is never admin
    expect(await checkAdmin(at, { env: authEnv, fetchImpl: rpc(() => json("true")) })).toEqual({
      state: "signed-out",
      ended: true,
    });
    expect(await checkAdmin(at, { env: authEnv, fetchImpl: rpc(() => json({}, 401)) })).toEqual({
      state: "signed-out",
    });
    expect(await checkAdmin(at, { env: authEnv, fetchImpl: rpc(() => json({}, 500)) })).toEqual({
      state: "error",
      why: "db",
    });
    const boom = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    expect(await checkAdmin(at, { env: authEnv, fetchImpl: boom })).toEqual({ state: "error", why: "db" });
  });

  it("anon key missing → off (no fetch); no cookies → signed-out; only rt → error refresh", async () => {
    const f = vi.fn();
    expect(
      await checkAdmin(jar({ ms_admin_at: "AT" }), {
        env: { SUPABASE_URL: SB_URL, SUPABASE_SERVICE_ROLE_KEY: "sb_secret_x" },
        fetchImpl: f,
      }),
    ).toEqual({ state: "off" });
    expect(await checkAdmin(jar({}), { env: authEnv, fetchImpl: f })).toEqual({ state: "signed-out" });
    expect(await checkAdmin(jar({ ms_admin_rt: "RT" }), { env: authEnv, fetchImpl: f })).toEqual({
      state: "error",
      why: "refresh",
    });
    expect(f).not.toHaveBeenCalled();
  });

  it("reads the __Secure- names on Vercel", async () => {
    const env = { ...authEnv, VERCEL: "1" };
    expect(await checkAdmin(jar({ ms_admin_at: "AT" }), { env, fetchImpl: vi.fn() })).toEqual({
      state: "signed-out",
    });
    expect(
      await checkAdmin(jar({ "__Secure-ms_admin_at": "AT" }), { env, fetchImpl: rpc(() => json(true)) }),
    ).toEqual({ state: "admin", token: "AT" });
  });
});
