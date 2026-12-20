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

describe("sendContact with the database (step 7)", () => {
  const SB = "https://abcd1234.supabase.co";
  type Routes = { rate?: number | boolean | "network"; insert?: number; patch?: number; resend?: number };
  /** One fake fetch for Supabase + Resend; records every call. */
  const net = (r: Routes = {}) => {
    const f = vi.fn(async (url: string, init?: RequestInit) => {
      if (url === `${SB}/rest/v1/rpc/contact_rate_hit` && r.rate === "network") throw new TypeError("fetch failed");
      if (url === `${SB}/rest/v1/rpc/contact_rate_hit`)
        return typeof r.rate === "number"
          ? new Response(null, { status: r.rate })
          : new Response(JSON.stringify(r.rate ?? true), { status: 200 });
      if (url === `${SB}/rest/v1/contact_message` && init?.method === "POST")
        return new Response(null, { status: r.insert ?? 201 });
      if (url.startsWith(`${SB}/rest/v1/contact_message?`) && init?.method === "PATCH")
        return new Response(null, { status: r.patch ?? 204 });
      if (url === "https://api.resend.com/emails") {
        const s = r.resend ?? 200;
        return new Response(JSON.stringify(s === 200 ? { id: "em_1" } : { message: "x" }), { status: s });
      }
      throw new Error(`unexpected fetch ${url}`);
    });
    vi.stubGlobal("fetch", f);
    return f;
  };
  const urls = (f: ReturnType<typeof net>) =>
    f.mock.calls.map(([u, i]) => `${(i as RequestInit | undefined)?.method ?? "GET"} ${String(u).split("?")[0]}`);
  const configure = (salt = "test-salt-not-real") => {
    vi.stubEnv("SUPABASE_URL", SB);
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "sb_secret_TEST_ONLY");
    vi.stubEnv("CONTACT_HASH_SALT", salt);
    vi.stubEnv("RESEND_API_KEY", "re_test");
  };

  it("configured + live: rate RPC → insert → Resend → mark sent; raw IP never sent to the DB", async () => {
    configure();
    mocks.headers = new Headers({ "x-vercel-forwarded-for": "192.0.2.44", "user-agent": "UA/1" });
    const f = net();
    expect(await sendContact(INITIAL_STATE, fd())).toEqual({ status: "sent", n: 1 });
    expect(urls(f)).toEqual([
      `POST ${SB}/rest/v1/rpc/contact_rate_hit`,
      `POST ${SB}/rest/v1/contact_message`,
      "POST https://api.resend.com/emails",
      `PATCH ${SB}/rest/v1/contact_message`,
    ]);
    const insert = JSON.parse(f.mock.calls[1][1]!.body as string);
    expect(insert).toMatchObject({ status: "received", user_agent: "UA/1", name: "Ada" });
    for (const [u, i] of f.mock.calls.filter(([u]) => String(u).startsWith(SB)))
      expect(String(u) + String(i?.body) + JSON.stringify(i?.headers)).not.toContain("192.0.2.44");
  });

  it("saved but the email failed → error/failed (the visitor gets the direct-email fallback), row marked failed", async () => {
    configure();
    const f = net({ resend: 500 });
    expect(await sendContact(INITIAL_STATE, fd())).toMatchObject({ status: "error", reason: "failed", values: { name: "Ada" } });
    expect(urls(f)).toContain(`POST ${SB}/rest/v1/contact_message`);
    expect(JSON.parse(f.mock.calls.at(-1)![1]!.body as string)).toEqual({ status: "failed", error_kind: "upstream" });
  });

  it("not saved and the email failed → error/failed, as before", async () => {
    configure();
    net({ insert: 500, resend: 500 });
    expect(await sendContact(INITIAL_STATE, fd())).toMatchObject({ status: "error", reason: "failed" });
  });

  it("the DB rate limit says no → error/limited, nothing saved or sent", async () => {
    configure();
    const f = net({ rate: false });
    expect(await sendContact(INITIAL_STATE, fd())).toMatchObject({ status: "error", reason: "limited" });
    expect(urls(f)).toEqual([`POST ${SB}/rest/v1/rpc/contact_rate_hit`]);
  });

  it("the DB rate limit is down → the memory limiter lets a real person through", async () => {
    configure();
    net({ rate: 503 });
    expect(await sendContact(INITIAL_STATE, fd())).toEqual({ status: "sent", n: 1 });
  });

  it("the DB is unreachable (network) → no insert / update attempted, the email still goes", async () => {
    configure();
    const f = net({ rate: "network" });
    expect(await sendContact(INITIAL_STATE, fd())).toEqual({ status: "sent", n: 1 });
    expect(urls(f)).toEqual([`POST ${SB}/rest/v1/rpc/contact_rate_hit`, "POST https://api.resend.com/emails"]);
  });

  it("unconfigured production + DB: saved and marked failed, but the visitor still sees error/unconfigured", async () => {
    configure();
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("VERCEL_ENV", "production");
    const f = net();
    expect(await sendContact(INITIAL_STATE, fd())).toMatchObject({ status: "error", reason: "unconfigured" });
    expect(urls(f)).toEqual([
      `POST ${SB}/rest/v1/rpc/contact_rate_hit`,
      `POST ${SB}/rest/v1/contact_message`,
      `PATCH ${SB}/rest/v1/contact_message`,
    ]);
    expect(JSON.parse(f.mock.calls.at(-1)![1]!.body as string)).toEqual({ status: "failed", error_kind: "unconfigured" });
  });

  it("no CONTACT_HASH_SALT → no database at all (step-8 behaviour)", async () => {
    configure("");
    const f = net();
    expect(await sendContact(INITIAL_STATE, fd())).toEqual({ status: "sent", n: 1 });
    expect(urls(f)).toEqual(["POST https://api.resend.com/emails"]);
  });

  it("pretend mode never touches the database", async () => {
    configure();
    vi.stubEnv("RESEND_API_KEY", "");
    const f = net();
    expect(await sendContact(INITIAL_STATE, fd())).toEqual({ status: "sent", dev: true, n: 1 });
    expect(f).not.toHaveBeenCalled();
  });
});
