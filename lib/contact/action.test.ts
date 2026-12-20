import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HONEYPOT } from "./spam";
import { INITIAL_STATE } from "./schema";

const mocks = vi.hoisted(() => ({
  headers: new Headers(),
  throwIn: null as null | Error,
}));

vi.mock("next/headers", () => ({ headers: async () => mocks.headers }));
vi.mock("./process", async (importOriginal) => {
  const real = await importOriginal<typeof import("./process")>();
  return {
    ...real,
    processContact: vi.fn((...args: Parameters<typeof real.processContact>) => {
      if (mocks.throwIn) throw mocks.throwIn;
      return real.processContact(...args);
    }),
  };
});

const { sendContact } = await import("./action");
const { processContact } = await import("./process");

const good = { name: "Ada", email: "ada@example.com", message: "Hello there, friend.", elapsed: "5000", [HONEYPOT]: "" };
const fd = (o: Record<string, string> = good) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};
let ipN = 0;
/** a fresh visitor per test, so the module's limiter never carries over */
const visitor = (extra: Record<string, string> = {}) => {
  ipN++;
  mocks.headers = new Headers({ "x-forwarded-for": `10.0.0.${ipN}`, ...extra });
};

beforeEach(() => {
  mocks.throwIn = null;
  vi.mocked(processContact).mockClear();
  for (const k of ["log", "info", "warn", "error"] as const) vi.spyOn(console, k).mockImplementation(() => {});
  vi.stubEnv("RESEND_API_KEY", "");
  vi.stubEnv("VERCEL_ENV", "");
  visitor();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("sendContact (the Server Action)", () => {
  it("counts n up from the previous state", async () => {
    const a = await sendContact(INITIAL_STATE, fd());
    const b = await sendContact(a, fd());
    expect([a.n, b.n]).toEqual([1, 2]);
  });

  it("keys the rate limit on x-vercel-forwarded-for, then x-real-ip, then the first x-forwarded-for hop", async () => {
    const ipOf = async (h: Record<string, string>) => {
      mocks.headers = new Headers(h);
      vi.mocked(processContact).mockClear();
      await sendContact(INITIAL_STATE, fd());
      return vi.mocked(processContact).mock.calls[0][1].ip;
    };
    expect(await ipOf({ "x-vercel-forwarded-for": "9.9.9.9", "x-real-ip": "8.8.8.8", "x-forwarded-for": "1.1.1.1" })).toBe("9.9.9.9");
    expect(await ipOf({ "x-real-ip": "8.8.8.8", "x-forwarded-for": "1.1.1.1" })).toBe("8.8.8.8");
    expect(await ipOf({ "x-forwarded-for": "7.7.7.7, 6.6.6.6" })).toBe("7.7.7.7");
    expect(await ipOf({})).toBe("unknown");
  });

  it("a spoofed x-forwarded-for cannot dodge the limit when Vercel's header is there", async () => {
    const results = [];
    for (let i = 0; i < 6; i++) {
      mocks.headers = new Headers({ "x-vercel-forwarded-for": "5.5.5.5", "x-forwarded-for": `1.2.3.${i}` });
      results.push(await sendContact(INITIAL_STATE, fd()));
    }
    expect(results.slice(0, 5).every((r) => r.status === "sent")).toBe(true);
    expect(results[5]).toMatchObject({ status: "error", reason: "limited" });
  });

  it("no key off production → pretend: sent + dev, nothing fetched", async () => {
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    expect(await sendContact(INITIAL_STATE, fd())).toEqual({ status: "sent", dev: true, n: 1 });
    expect(f).not.toHaveBeenCalled();
  });

  it("no key on Vercel production → error/unconfigured with the values, nothing fetched", async () => {
    vi.stubEnv("VERCEL_ENV", "production");
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    expect(await sendContact(INITIAL_STATE, fd())).toMatchObject({
      status: "error",
      reason: "unconfigured",
      values: { name: "Ada", email: "ada@example.com" },
    });
    expect(f).not.toHaveBeenCalled();
  });

  it("a key → live: the email goes to Resend, sent without the dev flag", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_from_env");
    const f = vi.fn(async () => new Response(JSON.stringify({ id: "em_9" }), { status: 200 }));
    vi.stubGlobal("fetch", f);
    expect(await sendContact(INITIAL_STATE, fd())).toEqual({ status: "sent", n: 1 });
    expect(f).toHaveBeenCalledTimes(1);
    expect((f.mock.calls[0] as unknown as [string])[0]).toBe("https://api.resend.com/emails");
  });

  it("an unexpected throw → error/failed with the typed values (nothing lost)", async () => {
    mocks.throwIn = new Error("boom");
    const r = await sendContact({ status: "idle", n: 4 }, fd({ ...good, message: "Please keep this text." }));
    expect(r).toEqual({
      status: "error",
      reason: "failed",
      values: { name: "Ada", email: "ada@example.com", message: "Please keep this text." },
      n: 5,
    });
    expect(console.error).toHaveBeenCalledWith("[contact] unexpected error:", "boom");
  });
});
