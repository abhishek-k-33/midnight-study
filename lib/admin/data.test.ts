import { describe, expect, it, vi } from "vitest";
import { getReadingRow, getStatus, listMessages, parseListParams, saveReading, setRead } from "./data";
import { ANON, authEnv, empty, fullEnv, json, SERVICE, type FetchFn } from "./test-helpers";

const ID = "3f2b8f3e-1c2d-4e5f-8a9b-0c1d2e3f4a5b";
const msg = {
  id: ID,
  created_at: "2026-12-20T10:00:00+00:00",
  name: "Asha",
  email: "asha@example.com",
  message: "Hello <b>there</b>",
  status: "received",
  error_kind: null,
  read_at: null,
};
const seq = (...answers: Response[]) => {
  const f = vi.fn<FetchFn>(async () => {
    const a = answers.shift();
    if (!a) throw new Error("unexpected fetch");
    return a;
  });
  return f;
};
const url = (f: ReturnType<typeof seq>, i = 0) => new URL(f.mock.calls[i][0]);
const hdr = (f: ReturnType<typeof seq>, i = 0) => f.mock.calls[i][1]?.headers as Record<string, string>;

describe("parseListParams", () => {
  it("defaults and validation", () => {
    expect(parseListParams({})).toEqual({ view: "inbox" });
    expect(parseListParams({ view: "spam", before: "2026-12-20T10:00:00.000Z", bid: ID })).toEqual({
      view: "spam",
      before: "2026-12-20T10:00:00.000Z",
      bid: ID,
    });
    // half a cursor is no cursor
    expect(parseListParams({ before: "2026-12-20T10:00:00.000Z" })).toEqual({ view: "inbox" });
    expect(parseListParams({ before: "2026-12-20T10:00:00.000Z", bid: "nope" })).toEqual({ view: "inbox" });
    expect(parseListParams({ view: "trash", before: "yesterday" })).toEqual({ view: "inbox" });
    expect(parseListParams({ view: ["spam", "inbox"] })).toEqual({ view: "spam" });
  });
});

describe("listMessages", () => {
  it("inbox: status=neq.spam, newest first, limit 50, user token", async () => {
    const f = seq(json([msg]));
    const r = await listMessages("AT", { view: "inbox" }, { env: authEnv, fetchImpl: f });
    expect(r).toEqual({ ok: true, data: { messages: [msg], more: false } });
    const u = url(f);
    expect(u.pathname).toBe("/rest/v1/contact_message");
    expect(u.searchParams.get("select")).toBe("id,created_at,name,email,message,status,error_kind,read_at");
    expect(u.searchParams.get("status")).toBe("neq.spam");
    expect(u.searchParams.get("order")).toBe("created_at.desc,id.desc");
    expect(u.searchParams.get("limit")).toBe("50");
    expect(u.searchParams.get("or")).toBeNull();
    expect(hdr(f)).toMatchObject({ apikey: ANON, authorization: "Bearer AT" });
  });

  it("spam + cursor (created_at, id); a full page means more", async () => {
    const rows = Array.from({ length: 50 }, () => msg);
    const f = seq(json(rows));
    const r = await listMessages(
      "AT",
      { view: "spam", before: "2026-12-20T10:00:00Z", bid: ID },
      { env: authEnv, fetchImpl: f },
    );
    expect(r.ok && r.data.more).toBe(true);
    expect(url(f).searchParams.get("status")).toBe("eq.spam");
    expect(url(f).searchParams.get("or")).toBe(
      `(created_at.lt."2026-12-20T10:00:00Z",and(created_at.eq."2026-12-20T10:00:00Z",id.lt."${ID}"))`,
    );
    expect(url(f).searchParams.get("created_at")).toBeNull();
  });

  it("bad rows → shape; http → kind", async () => {
    expect(await listMessages("AT", { view: "inbox" }, { env: authEnv, fetchImpl: seq(json([{ id: 1 }])) })).toEqual({
      ok: false,
      kind: "shape",
    });
    expect(await listMessages("AT", { view: "inbox" }, { env: authEnv, fetchImpl: seq(json({}, 500)) })).toEqual({
      ok: false,
      kind: "http",
    });
  });
});

describe("setRead", () => {
  it("PATCH id=eq.<uuid> with read_at now / null; 0 rows → not-found", async () => {
    const now = () => new Date("2026-12-20T12:00:00Z");
    const f = seq(json([{ id: ID }]), json([]));
    expect(await setRead("AT", ID, true, { env: authEnv, fetchImpl: f, now })).toEqual({ ok: true });
    expect(f.mock.calls[0][1]?.method).toBe("PATCH");
    expect(url(f).searchParams.get("id")).toBe(`eq.${ID}`);
    expect(url(f).searchParams.get("select")).toBe("id");
    expect(JSON.parse(String(f.mock.calls[0][1]?.body))).toEqual({ read_at: "2026-12-20T12:00:00.000Z" });
    expect(await setRead("AT", ID, false, { env: authEnv, fetchImpl: f })).toEqual({ ok: false, why: "not-found" });
    expect(JSON.parse(String(f.mock.calls[1][1]?.body))).toEqual({ read_at: null });
  });

  it("a bad id never reaches the DB; a DB failure is 'db'", async () => {
    const f = seq(json({}, 500));
    expect(await setRead("AT", "not-a-uuid", true, { env: authEnv, fetchImpl: f })).toEqual({
      ok: false,
      why: "not-found",
    });
    expect(f).not.toHaveBeenCalled();
    expect(await setRead("AT", ID, true, { env: authEnv, fetchImpl: f })).toEqual({ ok: false, why: "db" });
  });
});

describe("reading", () => {
  const row = { title: "Dune", author: "Frank Herbert", page: 1, total_pages: 10, note: "Good." };

  it("save: PATCH (no id in body) and done when a row came back", async () => {
    const f = seq(json([{ id: 1 }]));
    expect(await saveReading("AT", row, { env: authEnv, fetchImpl: f })).toEqual({ ok: true });
    expect(f).toHaveBeenCalledTimes(1);
    expect(f.mock.calls[0][1]?.method).toBe("PATCH");
    expect(url(f).searchParams.get("id")).toBe("eq.1");
    expect(JSON.parse(String(f.mock.calls[0][1]?.body))).toEqual(row);
    expect(hdr(f).authorization).toBe("Bearer AT");
  });

  it("save: PATCH returning 0 rows makes it INSERT {id:1,…}", async () => {
    const f = seq(json([]), empty(201));
    expect(await saveReading("AT", row, { env: authEnv, fetchImpl: f })).toEqual({ ok: true });
    expect(f.mock.calls[1][0]).toBe("https://abcd1234.supabase.co/rest/v1/reading");
    expect(f.mock.calls[1][1]?.method).toBe("POST");
    expect(hdr(f, 1).prefer).toBe("return=minimal");
    expect(JSON.parse(String(f.mock.calls[1][1]?.body))).toEqual({ id: 1, ...row });
  });

  it("save: an INSERT race (409) patches again; failures pass through", async () => {
    expect(await saveReading("AT", row, { env: authEnv, fetchImpl: seq(json([]), json({}, 409), json([{ id: 1 }])) })).toEqual({
      ok: true,
    });
    expect(await saveReading("AT", row, { env: authEnv, fetchImpl: seq(json({}, 403)) })).toEqual({
      ok: false,
      kind: "http",
      status: 403,
    });
  });

  it("prefill: the DB row, or the fallback when there is none", async () => {
    const f = seq(json([{ ...row, updated_at: "2026-12-20T10:00:00Z" }]), json([]));
    expect(await getReadingRow("AT", { env: authEnv, fetchImpl: f })).toEqual({
      ok: true,
      data: {
        values: { title: "Dune", author: "Frank Herbert", page: "1", pages: "10", note: "Good." },
        updatedAt: "2026-12-20T10:00:00Z",
        source: "db",
      },
    });
    expect(url(f).searchParams.get("select")).toBe("title,author,page,total_pages,note,updated_at");
    const fb = { title: "B", author: "A", page: 2, pages: 3, note: "N", placeholder: false };
    expect(await getReadingRow("AT", { env: authEnv, fetchImpl: f, fallback: fb })).toEqual({
      ok: true,
      data: { values: { title: "B", author: "A", page: "2", pages: "3", note: "N" }, updatedAt: null, source: "fallback" },
    });
  });
});

describe("getStatus", () => {
  it("service role read of the chesscom snapshot", async () => {
    const snap = { key: "chesscom", fetched_at: null, checked_at: "2026-12-20T10:00:00Z", ok: false, error: "upstream timeout" };
    const f = seq(json([snap]));
    const s = await getStatus({ env: fullEnv, fetchImpl: f });
    expect(s).toEqual({ auth: true, service: true, contactMode: "pretend", chess: { ok: true, row: snap } });
    expect(url(f).searchParams.get("key")).toBe("eq.chesscom");
    expect(url(f).searchParams.get("select")).toBe("key,fetched_at,checked_at,ok,error");
    expect(hdr(f).apikey).toBe(SERVICE);
    expect(hdr(f).authorization).toBeUndefined();
  });

  it("no service key: no fetch, chess off", async () => {
    const f = seq();
    expect(await getStatus({ env: { ...authEnv, VERCEL_ENV: "production" }, fetchImpl: f })).toEqual({
      auth: true,
      service: false,
      contactMode: "unconfigured",
      chess: { ok: false, kind: "off" },
    });
    expect(f).not.toHaveBeenCalled();
  });
});
