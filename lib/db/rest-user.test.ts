import { describe, expect, it, vi } from "vitest";
import { dbInsert, dbRpc, dbSelect, dbUpdate } from "./rest";

/** Step 7 admin additions to rest.ts: user mode, filters/order, dbUpdate, dbInsert. */

const SECRET = "sb_secret_TEST_ONLY";
const ANON = "sb_publishable_TEST_ONLY";
const env = { SUPABASE_URL: "https://abcd1234.supabase.co", SUPABASE_SERVICE_ROLE_KEY: SECRET, SUPABASE_ANON_KEY: ANON };
type F = (url: string, init?: RequestInit) => Promise<Response>;
const reply = (body: unknown, status = 200) =>
  vi.fn<F>(async () => (body === undefined ? new Response(null, { status }) : new Response(JSON.stringify(body), { status })));
const h = (f: ReturnType<typeof reply>, i = 0) => f.mock.calls[i][1]?.headers as Record<string, string>;

describe("rest.ts user mode", () => {
  it("anon key in apikey + Bearer user token; the service key is never sent", async () => {
    const f = reply(true);
    await dbRpc("am_i_admin", {}, { env, fetchImpl: f, as: { token: "USER_JWT" } });
    expect(h(f)).toMatchObject({ apikey: ANON, authorization: "Bearer USER_JWT" });
    expect(JSON.stringify(f.mock.calls[0])).not.toContain(SECRET);
  });

  it("needs SUPABASE_ANON_KEY and a non-empty token (config otherwise, no fetch)", async () => {
    const f = reply(true);
    expect(
      await dbRpc("am_i_admin", {}, { env: { ...env, SUPABASE_ANON_KEY: "" }, fetchImpl: f, as: { token: "T" } }),
    ).toEqual({ ok: false, kind: "config" });
    expect(await dbRpc("am_i_admin", {}, { env, fetchImpl: f, as: { token: " " } })).toEqual({
      ok: false,
      kind: "config",
    });
    expect(f).not.toHaveBeenCalled();
  });

  it("service mode is unchanged", async () => {
    const f = reply([]);
    await dbSelect("reading", { columns: ["title"] }, { env, fetchImpl: f });
    expect(h(f).apikey).toBe(SECRET);
    expect(h(f).authorization).toBeUndefined();
  });
});

describe("dbSelect filters and order", () => {
  it("encodes eq/neq/lt/is and order", async () => {
    const f = reply([]);
    await dbSelect(
      "contact_message",
      {
        columns: ["id"],
        filters: [
          ["status", "neq", "spam"],
          ["created_at", "lt", "2026-12-20T10:00:00.000+00:00"],
          ["read_at", "is", null],
          ["id", "eq", 7],
        ],
        order: { column: "created_at", dir: "desc" },
        limit: 50,
      },
      { env, fetchImpl: f },
    );
    const url = f.mock.calls[0][0];
    const u = new URL(url);
    expect(u.searchParams.get("status")).toBe("neq.spam");
    expect(u.searchParams.get("created_at")).toBe("lt.2026-12-20T10:00:00.000+00:00");
    expect(url).toContain("created_at=lt.2026-12-20T10%3A00%3A00.000%2B00%3A00");
    expect(u.searchParams.get("read_at")).toBe("is.null");
    expect(u.searchParams.get("id")).toBe("eq.7");
    expect(u.searchParams.get("order")).toBe("created_at.desc");
    expect(u.searchParams.get("limit")).toBe("50");
  });

  it("rejects bad identifiers, operators and is-values", async () => {
    const f = reply([]);
    const bad = [
      { columns: ["id"], filters: [["Status;drop", "eq", "x"]] },
      { columns: ["id"], filters: [["status", "like", "x"]] },
      { columns: ["id"], filters: [["status", "is", "true"]] },
      { columns: ["id"], filters: [["n", "eq", Number.NaN]] },
      { columns: ["id"], order: { column: "created_at desc", dir: "desc" } },
      { columns: ["id"], order: { column: "created_at", dir: "sideways" } },
    ];
    for (const opts of bad) {
      expect(await dbSelect("contact_message", opts as never, { env, fetchImpl: f })).toEqual({
        ok: false,
        kind: "config",
      });
    }
    expect(f).not.toHaveBeenCalled();
  });
});

describe("dbUpdate", () => {
  it("PATCH with filters, select=returning and return=representation; returns rows", async () => {
    const f = reply([{ id: "x" }]);
    const r = await dbUpdate(
      "contact_message",
      { read_at: null },
      { filters: [["id", "eq", "x"]], returning: ["id"] },
      { env, fetchImpl: f, as: { token: "T" } },
    );
    expect(r).toEqual({ ok: true, data: [{ id: "x" }] });
    const [url, init] = f.mock.calls[0];
    expect(url).toBe("https://abcd1234.supabase.co/rest/v1/contact_message?id=eq.x&select=id");
    expect(init?.method).toBe("PATCH");
    expect(h(f).prefer).toBe("return=representation");
    expect(JSON.parse(String(init?.body))).toEqual({ read_at: null });
  });

  it("0 rows is ok with an empty list; non-array is shape; http errors pass through", async () => {
    const opts = { filters: [["id", "eq", 1]] as [string, "eq", number][], returning: ["id"] };
    expect(await dbUpdate("reading", { note: "n" }, opts, { env, fetchImpl: reply([]) })).toEqual({ ok: true, data: [] });
    expect(await dbUpdate("reading", { note: "n" }, opts, { env, fetchImpl: reply({}) })).toEqual({
      ok: false,
      kind: "shape",
    });
    expect(await dbUpdate("reading", { note: "n" }, opts, { env, fetchImpl: reply({}, 403) })).toEqual({
      ok: false,
      kind: "http",
      status: 403,
    });
  });

  it("refuses no filters, no values, no returning, bad identifiers", async () => {
    const f = reply([]);
    const filters = [["id", "eq", 1]] as [string, "eq", number][];
    for (const [vals, opts] of [
      [{ note: "n" }, { filters: [], returning: ["id"] }],
      [{}, { filters, returning: ["id"] }],
      [{ note: "n" }, { filters, returning: [] }],
      [{ "note=1": "n" }, { filters, returning: ["id"] }],
    ] as const) {
      expect(await dbUpdate("reading", vals, opts as never, { env, fetchImpl: f })).toEqual({ ok: false, kind: "config" });
    }
    expect(f).not.toHaveBeenCalled();
  });
});

describe("dbInsert", () => {
  it("POST with return=minimal, no on_conflict", async () => {
    const f = reply(undefined, 201);
    expect(await dbInsert("reading", { id: 1, note: "n" }, { env, fetchImpl: f })).toEqual({ ok: true, data: undefined });
    const [url, init] = f.mock.calls[0];
    expect(url).toBe("https://abcd1234.supabase.co/rest/v1/reading");
    expect(init?.method).toBe("POST");
    expect(h(f).prefer).toBe("return=minimal");
    expect(await dbInsert("reading", { id: 1 }, { env, fetchImpl: reply(undefined, 409) })).toEqual({
      ok: false,
      kind: "http",
      status: 409,
    });
    expect(await dbInsert("reading", {}, { env, fetchImpl: f })).toEqual({ ok: false, kind: "config" });
  });
});
