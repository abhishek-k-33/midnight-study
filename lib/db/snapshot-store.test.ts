import { describe, expect, it, vi } from "vitest";
import { loadChessRapid } from "@/lib/live/chesscom";
import { liveSnapshotStore } from "./snapshot-store";

const env = {
  SUPABASE_URL: "https://abcd1234.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "sb_secret_TEST_ONLY",
};
const T0 = new Date("2026-12-20T10:00:00.000Z");
const T1 = new Date("2026-12-20T13:00:00.000Z");
const quiet = () => {};

type Call = [string, RequestInit];
const reply = (body: unknown, status = 200) =>
  vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async () =>
    body === undefined ? new Response(null, { status }) : new Response(JSON.stringify(body), { status }),
  );
const call = (f: ReturnType<typeof vi.fn>, i = 0) => f.mock.calls[i] as unknown as Call;
const bodyOf = (f: ReturnType<typeof vi.fn>, i = 0) => JSON.parse(String(call(f, i)[1].body));

describe("liveSnapshotStore.put (success)", () => {
  it("upserts every column: payload, fetched_at, checked_at, ok = true, error = null", async () => {
    const f = reply(undefined, 201);
    const store = liveSnapshotStore({ env, fetchImpl: f, now: () => T1 });
    await store.put("chesscom", { value: { rating: 1137, games: 4862 }, fetchedAt: T0.toISOString() });
    const [url, init] = call(f);
    expect(new URL(url).pathname).toBe("/rest/v1/live_snapshot");
    expect(new URL(url).searchParams.get("on_conflict")).toBe("key");
    expect((init.headers as Record<string, string>).prefer).toContain("resolution=merge-duplicates");
    expect(bodyOf(f)).toEqual({
      key: "chesscom",
      payload: { rating: 1137, games: 4862 },
      fetched_at: T0.toISOString(),
      checked_at: T1.toISOString(),
      ok: true,
      error: null,
    });
  });

  it("refuses a non-snapshot, a non-object payload or a bad key, without calling fetch", async () => {
    const f = reply(undefined, 201);
    const store = liveSnapshotStore({ env, fetchImpl: f });
    await expect(store.put("chesscom", { rating: 1 })).rejects.toThrow();
    await expect(store.put("chesscom", { value: [1, 2], fetchedAt: T0.toISOString() })).rejects.toThrow();
    await expect(store.put("chesscom", { value: { a: 1 }, fetchedAt: "yesterday" })).rejects.toThrow();
    await expect(
      store.put("chesscom:rapid", { value: { a: 1 }, fetchedAt: T0.toISOString() }),
    ).rejects.toThrow();
    await expect(
      store.put("chesscom", { value: { big: "x".repeat(70_000) }, fetchedAt: T0.toISOString() }),
    ).rejects.toThrow();
    expect(f).not.toHaveBeenCalled();
  });

  it("a DB error throws a message without the row", async () => {
    const store = liveSnapshotStore({ env, fetchImpl: reply({}, 500) });
    const err = await store
      .put("chesscom", { value: { rating: 1137 }, fetchedAt: T0.toISOString() })
      .catch((e: Error) => e);
    expect(String(err)).toMatch(/http/);
    expect(String(err)).not.toMatch(/1137/);
  });
});

describe("liveSnapshotStore.fail (failure)", () => {
  it("upserts only key, checked_at, ok = false, error: the last good payload is untouched", async () => {
    const f = reply(undefined, 201);
    const store = liveSnapshotStore({ env, fetchImpl: f, now: () => T1 });
    await store.fail!("chesscom", "timeout");
    const body = bodyOf(f);
    expect(body).toEqual({
      key: "chesscom",
      checked_at: T1.toISOString(),
      ok: false,
      error: "upstream timeout",
    });
    expect(body).not.toHaveProperty("payload");
    expect(body).not.toHaveProperty("fetched_at");
  });
});

describe("liveSnapshotStore.get", () => {
  it("selects explicit columns by key and maps to { value, fetchedAt }", async () => {
    const f = reply([
      { key: "chesscom", payload: { rating: 1137, games: 4862 }, fetched_at: "2026-12-20T10:00:00+00:00" },
    ]);
    const store = liveSnapshotStore({ env, fetchImpl: f });
    expect(await store.get("chesscom")).toEqual({
      value: { rating: 1137, games: 4862 },
      fetchedAt: "2026-12-20T10:00:00+00:00",
    });
    const u = new URL(call(f)[0]);
    expect(u.searchParams.get("select")).toBe("key,payload,fetched_at");
    expect(u.searchParams.get("key")).toBe("eq.chesscom");
    expect(u.searchParams.get("select")).not.toContain("error");
  });

  it("accepts Postgres timestamps with microseconds and +00:00", async () => {
    const at = "2026-12-20T10:00:00.123456+00:00";
    const f = reply([{ key: "chesscom", payload: { rating: 1137, games: 3 }, fetched_at: at }]);
    expect(await liveSnapshotStore({ env, fetchImpl: f }).get("chesscom")).toEqual({
      value: { rating: 1137, games: 3 },
      fetchedAt: at,
    });
    const stale = await loadChessRapid({
      fetchImpl: vi.fn(async () => new Response("{}", { status: 502 })),
      store: liveSnapshotStore({ env, fetchImpl: f }),
      log: quiet,
    });
    expect(stale).toMatchObject({ state: "stale", fetchedAt: at });
  });

  it("no row, or a row with payload null → null", async () => {
    expect(await liveSnapshotStore({ env, fetchImpl: reply([]) }).get("chesscom")).toBeNull();
    const failedOnly = reply([{ key: "chesscom", payload: null, fetched_at: null }]);
    expect(await liveSnapshotStore({ env, fetchImpl: failedOnly }).get("chesscom")).toBeNull();
  });

  it("a DB error throws (withSnapshot turns it into empty)", async () => {
    await expect(liveSnapshotStore({ env, fetchImpl: reply({}, 503) }).get("chesscom")).rejects.toThrow(
      /http/,
    );
  });
});

describe("with loadChessRapid", () => {
  const chessOk = vi.fn(
    async () =>
      new Response(
        JSON.stringify({ chess_rapid: { last: { rating: 1137 }, record: { win: 2, loss: 1, draw: 0 } } }),
        { status: 200 },
      ),
  );
  const chessDown = vi.fn(async () => new Response("{}", { status: 502 }));

  it("live → put; upstream down → fail + get → stale with the stored time", async () => {
    const db = vi.fn(async (_url: string, init?: RequestInit) => {
      if (init?.method === "GET") {
        return new Response(
          JSON.stringify([
            { key: "chesscom", payload: { rating: 1137, games: 3 }, fetched_at: T0.toISOString() },
          ]),
        );
      }
      return new Response(null, { status: 201 });
    });
    const store = liveSnapshotStore({ env, fetchImpl: db, now: () => T1 });

    const live = await loadChessRapid({ fetchImpl: chessOk, store, now: () => T0, log: quiet });
    expect(live.state).toBe("live");
    expect(bodyOf(db, 0)).toMatchObject({ key: "chesscom", ok: true, payload: { rating: 1137, games: 3 } });

    const stale = await loadChessRapid({ fetchImpl: chessDown, store, now: () => T1, log: quiet });
    expect(stale).toMatchObject({
      state: "stale",
      value: { rating: 1137, games: 3 },
      fetchedAt: T0.toISOString(),
      reason: "http",
    });
    expect(bodyOf(db, 1)).toEqual({
      key: "chesscom",
      checked_at: T1.toISOString(),
      ok: false,
      error: "upstream http",
    });
    expect(call(db, 2)[1].method).toBe("GET");
  });

  it("DB down: live still shows; failure → empty", async () => {
    const dbDown = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    const store = liveSnapshotStore({ env, fetchImpl: dbDown });
    expect((await loadChessRapid({ fetchImpl: chessOk, store, log: quiet })).state).toBe("live");
    expect((await loadChessRapid({ fetchImpl: chessDown, store, log: quiet })).state).toBe("empty");
  });
});
