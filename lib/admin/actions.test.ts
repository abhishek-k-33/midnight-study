import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { authEnv, empty, fullEnv, json, routes, type FetchFn } from "./test-helpers";

// next/* mocked: these only exist inside a Next request.
const jarState = new Map<string, string>();
const setCalls: Array<[string, string, Record<string, unknown>]> = [];
vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: (n: string) => (jarState.has(n) ? { value: jarState.get(n)! } : undefined),
    set: (n: string, v: string, o: Record<string, unknown>) => void setCalls.push([n, v, o]),
  })),
}));
class Redirect extends Error {
  constructor(public to: string) {
    super(`NEXT_REDIRECT ${to}`);
  }
}
vi.mock("next/navigation", () => ({
  redirect: vi.fn((to: string) => {
    throw new Redirect(to);
  }),
}));
const updateTag = vi.fn();
vi.mock("next/cache", () => ({ updateTag, refresh: vi.fn(), cacheTag: vi.fn(), cacheLife: vi.fn() }));
const loadChessRapid = vi.fn();
vi.mock("@/lib/live/chesscom", () => ({ loadChessRapid, CHESS_SNAPSHOT_KEY: "chesscom" }));

const { markReadAction, refreshChessAction, saveReadingAction, signOutAction } = await import("./actions");

const ID = "3f2b8f3e-1c2d-4e5f-8a9b-0c1d2e3f4a5b";
const fd = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};
const book = { title: "Dune", author: "Frank Herbert", page: "1", pages: "10", note: "Good." };
const redirectOf = async (p: Promise<unknown>) => {
  try {
    await p;
  } catch (e) {
    if (e instanceof Redirect) return e.to;
    throw e;
  }
  return null;
};
let fetchMock: ReturnType<typeof vi.fn<FetchFn>>;
const stubFetch = (f: ReturnType<typeof vi.fn<FetchFn>>) => {
  fetchMock = f;
  vi.stubGlobal("fetch", f);
};
const asAdmin = (extra: Parameters<typeof routes>[0] = []) =>
  stubFetch(routes([["/rpc/am_i_admin", () => json(true)], ...extra]));

beforeEach(() => {
  jarState.clear();
  setCalls.length = 0;
  updateTag.mockClear();
  loadChessRapid.mockReset();
  for (const [k, v] of Object.entries(fullEnv)) vi.stubEnv(k, v);
  vi.stubEnv("VERCEL", "");
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("every action redirects to /admin when not admin", () => {
  it("no cookie / not admin / 401", async () => {
    for (const answer of [null, json(false), json({}, 401)]) {
      if (answer) {
        jarState.set("ms_admin_at", "AT");
        stubFetch(routes([["/rpc/am_i_admin", () => answer.clone()]]));
      } else stubFetch(vi.fn<FetchFn>());
      expect(await redirectOf(markReadAction(fd({ id: ID, read: "1" })))).toBe("/admin");
      expect(await redirectOf(saveReadingAction({ status: "idle", n: 0 }, fd(book)))).toBe("/admin");
      expect(await redirectOf(refreshChessAction({ status: "idle", n: 0 }))).toBe("/admin");
    }
    expect(updateTag).not.toHaveBeenCalled();
    expect(loadChessRapid).not.toHaveBeenCalled();
    // nothing but the admin check was ever sent
    expect(fetchMock.mock.calls.every(([u]) => u.includes("/rpc/am_i_admin"))).toBe(true);
  });
});

describe("as admin", () => {
  beforeEach(() => jarState.set("ms_admin_at", "AT"));

  it("markRead: PATCH with the user token, back to the same view", async () => {
    asAdmin([["/contact_message", () => json([{ id: ID }])]]);
    const to = await redirectOf(
      markReadAction(fd({ id: ID, read: "1", view: "spam", before: "2026-12-20T10:00:00Z", bid: ID })),
    );
    expect(to).toBe(`/admin?view=spam&before=2026-12-20T10%3A00%3A00Z&bid=${ID}&n=read#m-${ID}`);
    const patch = fetchMock.mock.calls.find(([u]) => u.includes("/contact_message"))!;
    expect(patch[1]?.method).toBe("PATCH");
    expect((patch[1]?.headers as Record<string, string>).authorization).toBe("Bearer AT");
  });

  it("markRead: 0 rows → n=missing", async () => {
    asAdmin([["/contact_message", () => json([])]]);
    expect(await redirectOf(markReadAction(fd({ id: ID, read: "0" })))).toBe("/admin?n=missing#messages");
  });

  it("saveReading: updateTag only on success", async () => {
    asAdmin([["/rest/v1/reading", () => json([{ id: 1 }])]]);
    expect(await saveReadingAction({ status: "idle", n: 0 }, fd(book))).toEqual({
      status: "saved",
      values: book,
      n: 1,
    });
    expect(updateTag).toHaveBeenCalledWith("live:reading");

    updateTag.mockClear();
    asAdmin([["/rest/v1/reading", () => json({}, 403)]]);
    expect((await saveReadingAction({ status: "idle", n: 1 }, fd(book))).status).toBe("error");
    const invalid = await saveReadingAction({ status: "idle", n: 2 }, fd({ ...book, page: "11" }));
    expect(invalid).toMatchObject({ status: "invalid", n: 3, errors: { page: "Page can't be past the last page" } });
    expect(updateTag).not.toHaveBeenCalled();
  });

  it("refreshChess: live → updateTag; stale → no updateTag; no service key → off", async () => {
    asAdmin();
    loadChessRapid.mockResolvedValueOnce({
      state: "live",
      value: { rating: 1234, games: 10 },
      fetchedAt: "2026-12-20T10:00:00Z",
      checkedAt: "2026-12-20T10:00:00Z",
    });
    expect(await refreshChessAction({ status: "idle", n: 0 })).toMatchObject({ status: "live", rating: 1234, n: 1 });
    expect(updateTag).toHaveBeenCalledWith("live:chesscom");

    updateTag.mockClear();
    loadChessRapid.mockResolvedValueOnce({
      state: "stale",
      value: { rating: 1200, games: 9 },
      fetchedAt: "2026-12-20T07:00:00Z",
      checkedAt: "2026-12-20T10:00:00Z",
      reason: "timeout",
    });
    expect(await refreshChessAction({ status: "idle", n: 1 })).toMatchObject({
      status: "stale",
      reason: "timeout",
      age: "3h ago",
    });
    expect(updateTag).not.toHaveBeenCalled();

    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    expect(await refreshChessAction({ status: "idle", n: 2 })).toEqual({ status: "off", n: 3 });
    expect(loadChessRapid).toHaveBeenCalledTimes(2);
  });
});

describe("signOutAction", () => {
  it("logout ok → signed-out", async () => {
    jarState.set("ms_admin_at", "AT");
    stubFetch(routes([["/auth/v1/logout?scope=local", () => empty(204)]]));
    expect(await redirectOf(signOutAction())).toBe("/admin?e=signed-out");
  });

  it("only a refresh token: refresh first, then revoke with the new token", async () => {
    jarState.set("ms_admin_rt", "RT");
    stubFetch(
      routes([
        ["grant_type=refresh_token", () => json({ access_token: "NEW_AT", refresh_token: "RT2", expires_in: 3600 })],
        ["/auth/v1/logout?scope=local", () => empty(204)],
      ]),
    );
    expect(await redirectOf(signOutAction())).toBe("/admin?e=signed-out");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect((fetchMock.mock.calls[1][1]?.headers as Record<string, string>).authorization).toBe("Bearer NEW_AT");
    expect(setCalls).toHaveLength(3);
  });

  it("revoke can't be confirmed → e=signout-partial, cookies still deleted", async () => {
    jarState.set("ms_admin_rt", "RT");
    stubFetch(routes([["grant_type=refresh_token", () => json({}, 400)]]));
    expect(await redirectOf(signOutAction())).toBe("/admin?e=signout-partial");
    expect(setCalls).toHaveLength(3);
  });

  it("deletes all three cookies even when logout fails, then redirects (partial)", async () => {
    jarState.set("ms_admin_at", "AT");
    stubFetch(routes([["/auth/v1/logout?scope=local", () => json({}, 500)]]));
    expect(await redirectOf(signOutAction())).toBe("/admin?e=signout-partial");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect((fetchMock.mock.calls[0][1]?.headers as Record<string, string>).authorization).toBe("Bearer AT");
    expect(setCalls.map(([n, v, o]) => [n, v, o.path, o.maxAge])).toEqual([
      ["ms_admin_at", "", "/admin", 0],
      ["ms_admin_rt", "", "/admin", 0],
      ["ms_admin_pkce", "", "/admin/auth", 0],
    ]);
  });

  it("works with no cookie and no config (no fetch)", async () => {
    for (const k of Object.keys(authEnv)) vi.stubEnv(k, "");
    stubFetch(vi.fn<FetchFn>(async () => empty()));
    expect(await redirectOf(signOutAction())).toBe("/admin?e=signed-out");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(setCalls).toHaveLength(3);
  });
});
