import { describe, expect, it, vi } from "vitest";
import type { RateLimiter } from "@/lib/contact/rate-limit";
import { hashIp } from "./contact-store";
import { dbLimiter } from "./rate-limiter";

const env = { SUPABASE_URL: "https://abcd1234.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "sb_secret_TEST_ONLY" };
const SALT = "test-salt-not-real";
const IP = "198.51.100.9";

const reply = (body: unknown, status = 200) =>
  vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(
    async () => new Response(JSON.stringify(body), { status }),
  );
const fallback = (ok = true) => ({ hit: vi.fn<RateLimiter["hit"]>(async () => ({ ok })) });
const log = () => ({ warn: vi.fn() });

describe("dbLimiter", () => {
  it("calls contact_rate_hit with the IP's HMAC and the 5 / 30 per 10 min limits; true → ok", async () => {
    const f = reply(true);
    const fb = fallback();
    const l = dbLimiter({ salt: SALT, fallback: fb, deps: { env, fetchImpl: f } });
    expect(await l.hit(IP)).toEqual({ ok: true });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://abcd1234.supabase.co/rest/v1/rpc/contact_rate_hit");
    expect(JSON.parse(init.body as string)).toEqual({
      p_ip_hash: hashIp(IP, SALT),
      p_window_seconds: 600,
      p_max_per_ip: 5,
      p_max_global: 30,
    });
    expect(url + String(init.body)).not.toContain(IP);
    expect(fb.hit).not.toHaveBeenCalled();
  });

  it("false → blocked (the fallback is not asked)", async () => {
    const fb = fallback(true);
    const l = dbLimiter({ salt: SALT, fallback: fb, deps: { env, fetchImpl: reply(false) } });
    expect(await l.hit(IP)).toEqual({ ok: false });
    expect(fb.hit).not.toHaveBeenCalled();
  });

  const hang = () =>
    vi.fn(
      (_u: string, init?: RequestInit) =>
        new Promise<Response>((_, reject) => init?.signal?.addEventListener("abort", () => reject(init.signal!.reason))),
    );
  it.each([
    ["HTTP 500", () => reply({ message: "boom" }, 500), "http", false],
    ["not a boolean", () => reply({ allowed: true }), "shape", false],
    ["network error", () => vi.fn(async () => Promise.reject(new TypeError("fetch failed"))), "network", true],
    ["timeout", hang, "timeout", true],
  ])("DB failure (%s) → the memory limiter decides; logs only the kind", async (_n, mk, kind, down) => {
    for (const verdict of [true, false]) {
      const fb = fallback(verdict);
      const lg = log();
      const l = dbLimiter({ salt: SALT, fallback: fb, deps: { env, fetchImpl: mk(), timeoutMs: 20 }, log: lg });
      expect(await l.hit(IP)).toEqual(down ? { ok: verdict, dbDown: true } : { ok: verdict });
      expect(fb.hit).toHaveBeenCalledWith(IP);
      expect(lg.warn).toHaveBeenCalledWith(expect.stringContaining("memory limiter"), kind);
    }
  });

  it("no DB config → the memory limiter decides, nothing fetched", async () => {
    const f = reply(true);
    const fb = fallback();
    const l = dbLimiter({ salt: SALT, fallback: fb, deps: { env: {}, fetchImpl: f }, log: log() });
    expect(await l.hit(IP)).toEqual({ ok: true });
    expect(f).not.toHaveBeenCalled();
  });
});
