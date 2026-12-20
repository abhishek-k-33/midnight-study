import { describe, expect, it, vi } from "vitest";
import { CHESSCOM_STATS_URL, FETCH_TIMEOUT_MS, fetchChessStats, loadChessRapid } from "./chesscom";
import { formatAge, memoryStore, noopStore, type SnapshotStore } from "./snapshot";

/** Trimmed copy of the real response (2026-12-20), bullet included on purpose. */
const REAL = {
  chess_daily: { last: { rating: 825, date: 1790837838, rd: 102 }, record: { win: 9, loss: 15, draw: 1 } },
  chess_rapid: {
    last: { rating: 1137, date: 1797706120, rd: 25 },
    best: { rating: 1325, date: 1795421969, game: "https://www.chess.com/game/live/187966469794" },
    record: { win: 2310, loss: 2262, draw: 290 },
  },
  chess_bullet: { last: { rating: 404, date: 1783180429, rd: 123 }, record: { win: 6, loss: 8, draw: 0 } },
  chess_blitz: { last: { rating: 777, date: 1792068480, rd: 49 }, record: { win: 282, loss: 282, draw: 25 } },
  fide: 0,
  tactics: { highest: { rating: 1584 } },
  puzzle_rush: {},
};

const T0 = new Date("2026-12-20T10:00:00.000Z");
const now = () => T0;
const quiet = () => {};

const json = (body: unknown, status = 200) =>
  vi.fn(
    async () =>
      new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } }),
  );

/** A fetch that never answers until its signal aborts (like a hung server). Fresh per test. */
const hanging = () =>
  vi.fn(
    (_url: string, init?: RequestInit) =>
      new Promise<Response>((_, reject) => {
        const signal = init?.signal;
        signal?.addEventListener("abort", () => reject(signal.reason));
      }),
  );

/** Headers arrive at once, then the body stalls until the signal aborts. Fresh per test. */
const stalledBody = () =>
  vi.fn(async (_url: string, init?: RequestInit) => {
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('{"chess_rapid":'));
        init?.signal?.addEventListener("abort", () => controller.error(init.signal!.reason));
      },
    });
    return new Response(body, { status: 200, headers: { "content-type": "application/json" } });
  });

describe("fetchChessStats", () => {
  it("returns Rapid rating and games (wins + losses + draws)", async () => {
    const f = json(REAL);
    const r = await fetchChessStats(f, { now });
    expect(r).toEqual({ ok: true, rapid: { rating: 1137, games: 4862 }, fetchedAt: T0.toISOString() });
  });

  it("calls the public endpoint with a generic user agent and a timeout signal", async () => {
    const f = json(REAL);
    await fetchChessStats(f, { now });
    expect(f).toHaveBeenCalledTimes(1);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(CHESSCOM_STATS_URL);
    expect(url).toContain("/player/mysticaldude/stats");
    const headers = init.headers as Record<string, string>;
    expect(headers["user-agent"]).toBe("midnight-study-portfolio/1.0");
    expect(headers["user-agent"]).not.toMatch(/@|https?:/);
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("never exposes Bullet (or any other mode)", async () => {
    const r = await fetchChessStats(json(REAL), { now });
    const text = JSON.stringify(r);
    expect(text).not.toMatch(/bullet|blitz|daily|404|best|tactics/i);
    expect(r.ok && Object.keys(r.rapid).sort()).toEqual(["games", "rating"]);
  });

  it("tolerates unknown keys and a missing draw count", async () => {
    const body = {
      ...REAL,
      brand_new_mode: { x: 1 },
      chess_rapid: { ...REAL.chess_rapid, record: { win: 3, loss: 2 }, extra: true },
    };
    const r = await fetchChessStats(json(body), { now });
    expect(r).toMatchObject({ ok: true, rapid: { rating: 1137, games: 5 } });
  });

  it("missing rapid → shape", async () => {
    const noRapid = { ...REAL, chess_rapid: undefined }; // JSON drops it
    expect(await fetchChessStats(json(noRapid))).toEqual({ ok: false, kind: "shape" });
  });

  it.each([
    [
      "rating is a string",
      { chess_rapid: { last: { rating: "1137" }, record: { win: 1, loss: 1, draw: 0 } } },
    ],
    ["record missing", { chess_rapid: { last: { rating: 1137 } } }],
    ["negative wins", { chess_rapid: { last: { rating: 1137 }, record: { win: -1, loss: 1, draw: 0 } } }],
    ["body is an array", []],
    ["body is null", null],
  ])("bad shape (%s) → shape", async (_name, body) => {
    expect(await fetchChessStats(json(body))).toEqual({ ok: false, kind: "shape" });
  });

  it("invalid JSON → shape", async () => {
    const f = vi.fn(async () => new Response("<html>oops</html>", { status: 200 }));
    expect(await fetchChessStats(f)).toEqual({ ok: false, kind: "shape" });
  });

  it.each([404, 429, 500, 503])("HTTP %i → http", async (status) => {
    expect(await fetchChessStats(json({ code: 0, message: "nope" }, status))).toEqual({
      ok: false,
      kind: "http",
    });
  });

  it("network error → network", async () => {
    const f = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    expect(await fetchChessStats(f)).toEqual({ ok: false, kind: "network" });
  });

  it("slow upstream → timeout (and does not wait past the limit)", async () => {
    const started = Date.now();
    expect(await fetchChessStats(hanging(), { timeoutMs: 30 })).toEqual({ ok: false, kind: "timeout" });
    expect(Date.now() - started).toBeLessThan(1000);
  });

  it("body stalls after the headers → timeout (the limit covers the body too)", async () => {
    const started = Date.now();
    expect(await fetchChessStats(stalledBody(), { timeoutMs: 30 })).toEqual({ ok: false, kind: "timeout" });
    expect(Date.now() - started).toBeLessThan(1000);
  });

  it("non-OK: the unread error body is cancelled", async () => {
    const cancel = vi.fn();
    const body = new ReadableStream({ cancel });
    const f = vi.fn(async () => new Response(body, { status: 503 }));
    expect(await fetchChessStats(f)).toEqual({ ok: false, kind: "http" });
    expect(cancel).toHaveBeenCalledTimes(1);
  });

  it("uses a 3 s timeout by default", async () => {
    const spy = vi.spyOn(AbortSignal, "timeout");
    try {
      await fetchChessStats(json(REAL), { now });
      expect(spy).toHaveBeenCalledWith(3000);
      expect(FETCH_TIMEOUT_MS).toBe(3000);
    } finally {
      spy.mockRestore();
    }
  });
});

describe("loadChessRapid (live → stale → empty)", () => {
  it("live: returns the value and saves it as the last good one", async () => {
    const store = memoryStore();
    const r = await loadChessRapid({ fetchImpl: json(REAL), store, now, log: quiet });
    expect(r).toEqual({
      state: "live",
      value: { rating: 1137, games: 4862 },
      fetchedAt: T0.toISOString(),
      checkedAt: T0.toISOString(),
    });
    expect(await store.get("chesscom")).toEqual({
      value: { rating: 1137, games: 4862 },
      fetchedAt: T0.toISOString(),
    });
  });

  it("stale: upstream fails after a good read → last good value with its time", async () => {
    const store = memoryStore();
    await loadChessRapid({ fetchImpl: json(REAL), store, now, log: quiet });
    const later = () => new Date(T0.getTime() + 3 * 3600_000);
    for (const fetchImpl of [json({}, 500), json({}, 404), json({ nope: 1 }), hanging()]) {
      const r = await loadChessRapid({ fetchImpl, store, now: later, timeoutMs: 20, log: quiet });
      expect(r).toMatchObject({
        state: "stale",
        value: { rating: 1137, games: 4862 },
        fetchedAt: T0.toISOString(),
        checkedAt: later().toISOString(),
      });
    }
  });

  it("empty: upstream fails and there is no snapshot", async () => {
    const r = await loadChessRapid({ fetchImpl: json({}, 500), store: noopStore, now, log: quiet });
    expect(r).toEqual({ state: "empty", checkedAt: T0.toISOString(), reason: "http" });
  });

  it("empty: a corrupt snapshot row is ignored, not shown", async () => {
    const store: SnapshotStore = {
      get: async () => ({ value: { rating: "high" }, fetchedAt: "yesterday" }),
      put: async () => {},
    };
    const r = await loadChessRapid({ fetchImpl: json({}, 503), store, now, log: quiet });
    expect(r.state).toBe("empty");
  });

  it("a broken store never breaks the page", async () => {
    const broken: SnapshotStore = {
      get: async () => {
        throw new Error("db down");
      },
      put: async () => {
        throw new Error("db down");
      },
    };
    expect((await loadChessRapid({ fetchImpl: json(REAL), store: broken, now, log: quiet })).state).toBe(
      "live",
    );
    expect((await loadChessRapid({ fetchImpl: json({}, 500), store: broken, now, log: quiet })).state).toBe(
      "empty",
    );
  });

  it("stale even when recording the failure throws (fail and get run independently)", async () => {
    const inner = memoryStore();
    await loadChessRapid({ fetchImpl: json(REAL), store: inner, now, log: quiet });
    const log = vi.fn();
    const store: SnapshotStore = {
      get: inner.get,
      put: inner.put,
      fail: async () => {
        throw new Error("db write down");
      },
    };
    const r = await loadChessRapid({ fetchImpl: json({}, 500), store, now, log });
    expect(r).toMatchObject({ state: "stale", value: { rating: 1137, games: 4862 } });
    expect(log.mock.calls.map((c) => String(c[0])).join("\n")).toContain("could not record the failed check");
  });

  it("fail and get start together, not one after the other", async () => {
    let failPending = false;
    let getStartedWhileFailPending = false;
    const store: SnapshotStore = {
      get: async () => {
        getStartedWhileFailPending = failPending;
        return null;
      },
      put: async () => {},
      fail: () => {
        failPending = true;
        return new Promise<void>((resolve) =>
          setTimeout(() => {
            failPending = false;
            resolve();
          }, 20),
        );
      },
    };
    await loadChessRapid({ fetchImpl: json({}, 500), store, now, log: quiet });
    expect(getStartedWhileFailPending).toBe(true);
  });

  it("logs the failure kind but never the value", async () => {
    const log = vi.fn();
    const store = memoryStore();
    await loadChessRapid({ fetchImpl: json(REAL), store, now, log });
    await loadChessRapid({ fetchImpl: json({}, 500), store, now, log });
    const lines = log.mock.calls.map((c) => String(c[0])).join("\n");
    expect(lines).toContain("http");
    expect(lines).not.toMatch(/1137|4862/);
  });

  it("never exposes Bullet in any state", async () => {
    const store = memoryStore();
    const live = await loadChessRapid({ fetchImpl: json(REAL), store, now, log: quiet });
    const stale = await loadChessRapid({ fetchImpl: json({}, 500), store, now, log: quiet });
    for (const r of [live, stale]) expect(JSON.stringify(r)).not.toMatch(/bullet|404/i);
  });
});

describe("formatAge", () => {
  const at = (mins: number) => new Date(T0.getTime() + mins * 60_000).toISOString();
  it.each([
    [0, "just now"],
    [45, "45m ago"],
    [60, "1h ago"],
    [3 * 60 + 20, "3h ago"],
    [47 * 60, "47h ago"],
    [72 * 60, "3d ago"],
  ])("%i minutes → %s", (mins, label) => {
    expect(formatAge(T0.toISOString(), at(mins))).toBe(label);
  });
  it("bad input never throws", () => {
    expect(formatAge("nope", T0.toISOString())).toBe("a while ago");
  });
});
