import { describe, expect, it, vi } from "vitest";
import { DB_TIMEOUT_MS, dbConfigured, dbInsert, dbRpc, dbSelect, dbUpdate, dbUpsert } from "./rest";

const SECRET = "sb_secret_TEST_ONLY_not_a_real_key";
const JWT_KEY = "eyJhbGciOiJIUzI1NiJ9.TEST.ONLY";
const env = { SUPABASE_URL: "https://abcd1234.supabase.co/", SUPABASE_SERVICE_ROLE_KEY: SECRET };

type Call = [string, RequestInit];
const reply = (body: unknown, status = 200) =>
  vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async () =>
    body === undefined ? new Response(null, { status }) : new Response(JSON.stringify(body), { status }),
  );
/** Fresh per test: never answers until the signal aborts. */
const hanging = () =>
  vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(
    (_url, init) =>
      new Promise<Response>((_, reject) => {
        init?.signal?.addEventListener("abort", () => reject(init.signal!.reason));
      }),
  );
/** Fresh per test: headers at once, then the body stalls until the signal aborts. */
const stalledBody = () =>
  vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async (_url, init) => {
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode("[{"));
        init?.signal?.addEventListener("abort", () => controller.error(init.signal!.reason));
      },
    });
    return new Response(body, { status: 200 });
  });
const call = (f: ReturnType<typeof vi.fn>, i = 0) => f.mock.calls[i] as unknown as Call;
const headersOf = (init: RequestInit) => init.headers as Record<string, string>;

describe("dbConfigured", () => {
  it("needs both env vars", () => {
    expect(dbConfigured(env)).toBe(true);
    expect(dbConfigured({})).toBe(false);
    expect(dbConfigured({ SUPABASE_URL: env.SUPABASE_URL })).toBe(false);
    expect(dbConfigured({ SUPABASE_SERVICE_ROLE_KEY: SECRET })).toBe(false);
    expect(dbConfigured({ SUPABASE_URL: " ", SUPABASE_SERVICE_ROLE_KEY: " " })).toBe(false);
  });

  it("rejects bad or plain-http URLs (except localhost)", () => {
    expect(dbConfigured({ ...env, SUPABASE_URL: "not a url" })).toBe(false);
    expect(dbConfigured({ ...env, SUPABASE_URL: "http://abcd.supabase.co" })).toBe(false);
    expect(dbConfigured({ ...env, SUPABASE_URL: "http://127.0.0.1:54321" })).toBe(true);
  });

  it("does not read NEXT_PUBLIC_ variants", () => {
    expect(
      dbConfigured({
        NEXT_PUBLIC_SUPABASE_URL: env.SUPABASE_URL,
        NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY: SECRET,
      }),
    ).toBe(false);
  });
});

describe("dbSelect", () => {
  it("lists columns, encodes eq filters and limit, sends the key only in apikey (sb_secret_)", async () => {
    const f = reply([{ title: "x" }]);
    const r = await dbSelect(
      "reading",
      { columns: ["title", "note"], eq: { id: 1 }, limit: 1 },
      { env, fetchImpl: f },
    );
    expect(r).toEqual({ ok: true, data: [{ title: "x" }] });
    const [url, init] = call(f);
    const u = new URL(url);
    expect(u.origin + u.pathname).toBe("https://abcd1234.supabase.co/rest/v1/reading");
    expect(u.searchParams.get("select")).toBe("title,note");
    expect(u.searchParams.get("id")).toBe("eq.1");
    expect(u.searchParams.get("limit")).toBe("1");
    expect(url).not.toContain("*");
    expect(init.method).toBe("GET");
    expect(headersOf(init).apikey).toBe(SECRET);
    expect(headersOf(init).authorization).toBeUndefined();
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("adds Authorization: Bearer for a legacy JWT service_role key", async () => {
    const f = reply([]);
    await dbSelect(
      "reading",
      { columns: ["title"] },
      { env: { ...env, SUPABASE_SERVICE_ROLE_KEY: JWT_KEY }, fetchImpl: f },
    );
    expect(headersOf(call(f)[1])).toMatchObject({ apikey: JWT_KEY, authorization: `Bearer ${JWT_KEY}` });
  });

  it("URL-encodes filter values (no query injection)", async () => {
    const f = reply([]);
    await dbSelect("live_snapshot", { columns: ["key"], eq: { key: "a&select=*" } }, { env, fetchImpl: f });
    const u = new URL(call(f)[0]);
    expect(u.searchParams.getAll("select")).toEqual(["key"]);
    expect(u.searchParams.get("key")).toBe("eq.a&select=*");
  });

  it("refuses no columns, '*' and odd identifiers without calling fetch", async () => {
    const f = reply([]);
    for (const [table, columns] of [
      ["reading", []],
      ["reading", ["*"]],
      ["reading", ["title,note"]],
      ["reading?x=1", ["title"]],
      ["Reading", ["title"]],
    ] as const) {
      expect(await dbSelect(table, { columns }, { env, fetchImpl: f })).toEqual({
        ok: false,
        kind: "config",
      });
    }
    expect(f).not.toHaveBeenCalled();
  });

  it("no env → config, without calling fetch", async () => {
    const f = reply([]);
    expect(await dbSelect("reading", { columns: ["title"] }, { env: {}, fetchImpl: f })).toEqual({
      ok: false,
      kind: "config",
    });
    expect(f).not.toHaveBeenCalled();
  });

  it.each([401, 404, 500])("HTTP %i → http with status", async (status) => {
    const r = await dbSelect(
      "reading",
      { columns: ["title"] },
      { env, fetchImpl: reply({ message: "row data" }, status) },
    );
    expect(r).toEqual({ ok: false, kind: "http", status });
  });

  it("non-array or non-JSON body → shape", async () => {
    expect(await dbSelect("reading", { columns: ["title"] }, { env, fetchImpl: reply({ a: 1 }) })).toEqual({
      ok: false,
      kind: "shape",
    });
    const notJson = vi.fn(async () => new Response("<html>", { status: 200 }));
    expect(await dbSelect("reading", { columns: ["title"] }, { env, fetchImpl: notJson })).toEqual({
      ok: false,
      kind: "shape",
    });
  });

  it("network error → network (never throws)", async () => {
    const boom = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    expect(await dbSelect("reading", { columns: ["title"] }, { env, fetchImpl: boom })).toEqual({
      ok: false,
      kind: "network",
    });
  });

  it("hung server → timeout", async () => {
    const r = await dbSelect("reading", { columns: ["title"] }, { env, fetchImpl: hanging(), timeoutMs: 20 });
    expect(r).toEqual({ ok: false, kind: "timeout" });
  });

  it("body stalls after the headers → timeout", async () => {
    const r = await dbSelect(
      "reading",
      { columns: ["title"] },
      { env, fetchImpl: stalledBody(), timeoutMs: 20 },
    );
    expect(r).toEqual({ ok: false, kind: "timeout" });
  });

  it("an HTTP error body is cancelled, never read", async () => {
    const cancel = vi.fn();
    const f = vi.fn(async () => new Response(new ReadableStream({ cancel }), { status: 500 }));
    expect(await dbSelect("reading", { columns: ["title"] }, { env, fetchImpl: f })).toEqual({
      ok: false,
      kind: "http",
      status: 500,
    });
    expect(cancel).toHaveBeenCalledTimes(1);
  });

  it("defaults to a 3 s timeout", async () => {
    const spy = vi.spyOn(AbortSignal, "timeout");
    try {
      await dbSelect("reading", { columns: ["title"] }, { env, fetchImpl: reply([]) });
      expect(spy).toHaveBeenCalledWith(3000);
      expect(DB_TIMEOUT_MS).toBe(3000);
    } finally {
      spy.mockRestore();
    }
  });

  it("results never contain the key", async () => {
    for (const f of [reply([], 500), hanging(), reply({})]) {
      const r = await dbSelect("reading", { columns: ["title"] }, { env, fetchImpl: f, timeoutMs: 20 });
      expect(JSON.stringify(r)).not.toContain(SECRET);
    }
  });
});

describe("dbUpsert", () => {
  it("POSTs JSON with on_conflict and Prefer merge-duplicates, return=minimal", async () => {
    const f = reply(undefined, 201);
    const row = { key: "chesscom", ok: false };
    expect(await dbUpsert("live_snapshot", row, { onConflict: ["key"] }, { env, fetchImpl: f })).toEqual({
      ok: true,
      data: undefined,
    });
    const [url, init] = call(f);
    const u = new URL(url);
    expect(u.pathname).toBe("/rest/v1/live_snapshot");
    expect(u.searchParams.get("on_conflict")).toBe("key");
    expect(init.method).toBe("POST");
    expect(headersOf(init)).toMatchObject({
      prefer: "resolution=merge-duplicates,return=minimal",
      "content-type": "application/json",
      apikey: SECRET,
    });
    expect(JSON.parse(String(init.body))).toEqual(row);
  });

  it("refuses odd column names and empty input", async () => {
    const f = reply(undefined, 201);
    expect(
      await dbUpsert("live_snapshot", { "key;drop": 1 }, { onConflict: ["key"] }, { env, fetchImpl: f }),
    ).toMatchObject({ ok: false, kind: "config" });
    expect(await dbUpsert("live_snapshot", [], { onConflict: ["key"] }, { env, fetchImpl: f })).toMatchObject(
      { ok: false, kind: "config" },
    );
    expect(
      await dbUpsert("live_snapshot", { key: "a" }, { onConflict: [] }, { env, fetchImpl: f }),
    ).toMatchObject({ ok: false, kind: "config" });
    expect(f).not.toHaveBeenCalled();
  });

  it("HTTP 409/400 → http", async () => {
    expect(
      await dbUpsert(
        "live_snapshot",
        { key: "a" },
        { onConflict: ["key"] },
        { env, fetchImpl: reply({}, 400) },
      ),
    ).toEqual({ ok: false, kind: "http", status: 400 });
  });
});

describe("dbUpsert batches", () => {
  it("sends several rows with the same keys as one array", async () => {
    const f = reply(undefined, 201);
    const rows = [
      { key: "a", ok: true },
      { ok: false, key: "b" },
    ];
    expect(await dbUpsert("live_snapshot", rows, { onConflict: ["key"] }, { env, fetchImpl: f })).toEqual({
      ok: true,
      data: undefined,
    });
    expect(JSON.parse(String(call(f)[1].body))).toEqual(rows);
  });

  it("refuses rows with differing key sets (a missing column would become null)", async () => {
    const f = reply(undefined, 201);
    const rows = [
      { key: "a", payload: { x: 1 }, ok: true },
      { key: "b", ok: false },
    ];
    expect(await dbUpsert("live_snapshot", rows, { onConflict: ["key"] }, { env, fetchImpl: f })).toEqual({
      ok: false,
      kind: "config",
    });
    expect(f).not.toHaveBeenCalled();
  });
});

describe("dbRpc", () => {
  it("POSTs named args to /rpc/<fn> and returns the JSON", async () => {
    const f = reply(true);
    const r = await dbRpc("contact_rate_hit", { p_ip_hash: "a".repeat(64) }, { env, fetchImpl: f });
    expect(r).toEqual({ ok: true, data: true });
    const [url, init] = call(f);
    expect(new URL(url).pathname).toBe("/rest/v1/rpc/contact_rate_hit");
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({ p_ip_hash: "a".repeat(64) });
  });

  it("refuses an odd function name", async () => {
    const f = reply(true);
    expect(await dbRpc("../reading", {}, { env, fetchImpl: f })).toEqual({ ok: false, kind: "config" });
    expect(f).not.toHaveBeenCalled();
  });
});

describe("dbInsert", () => {
  it("POSTs one row to /<table> with Prefer return=minimal (no merge)", async () => {
    const f = reply(undefined, 201);
    expect(await dbInsert("contact_message", { id: "x", name: "A" }, { env, fetchImpl: f })).toEqual({
      ok: true,
      data: undefined,
    });
    const [url, init] = call(f);
    expect(url).toBe("https://abcd1234.supabase.co/rest/v1/contact_message");
    expect(init.method).toBe("POST");
    expect(headersOf(init).prefer).toBe("return=minimal");
    expect(JSON.parse(init.body as string)).toEqual({ id: "x", name: "A" });
  });

  it("refuses odd names / empty rows without fetching; 409 → http", async () => {
    const f = reply(undefined, 409);
    expect(await dbInsert("contact_message", {}, { env, fetchImpl: f })).toEqual({ ok: false, kind: "config" });
    expect(await dbInsert("bad;table", { a: 1 }, { env, fetchImpl: f })).toEqual({ ok: false, kind: "config" });
    expect(f).not.toHaveBeenCalled();
    expect(await dbInsert("t", { a: 1 }, { env, fetchImpl: f })).toEqual({ ok: false, kind: "http", status: 409 });
  });
});

describe("dbUpdate", () => {
  it("PATCHes with encoded eq filters and Prefer return=minimal", async () => {
    const f = reply(undefined, 204);
    const r = await dbUpdate("contact_message", { status: "sent" }, { eq: { id: "a&b=c" } }, { env, fetchImpl: f });
    expect(r).toEqual({ ok: true, data: undefined });
    const [url, init] = call(f);
    const u = new URL(url);
    expect(u.pathname).toBe("/rest/v1/contact_message");
    expect(u.searchParams.get("id")).toBe("eq.a&b=c");
    expect([...u.searchParams.keys()]).toEqual(["id"]);
    expect(init.method).toBe("PATCH");
    expect(headersOf(init).prefer).toBe("return=minimal");
    expect(JSON.parse(init.body as string)).toEqual({ status: "sent" });
  });

  it("refuses no filter (never updates a whole table), no values or odd names", async () => {
    const f = reply(undefined, 204);
    expect(await dbUpdate("t", { a: 1 }, { eq: {} }, { env, fetchImpl: f })).toEqual({ ok: false, kind: "config" });
    expect(await dbUpdate("t", {}, { eq: { id: 1 } }, { env, fetchImpl: f })).toEqual({ ok: false, kind: "config" });
    expect(await dbUpdate("t", { "a b": 1 }, { eq: { id: 1 } }, { env, fetchImpl: f })).toEqual({
      ok: false,
      kind: "config",
    });
    expect(f).not.toHaveBeenCalled();
  });
});
