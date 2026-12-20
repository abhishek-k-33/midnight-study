import { describe, expect, it, vi } from "vitest";
import { reading as contentReading } from "@/content/reading";
import { fallbackReading, loadReading, READING_COLUMNS } from "./reading-source";

const env = {
  SUPABASE_URL: "https://abcd1234.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "sb_secret_TEST_ONLY",
};
const quiet = () => {};
const reply = (body: unknown, status = 200) =>
  vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(
    async () => new Response(JSON.stringify(body), { status }),
  );

const ROW = {
  title: "Dune",
  author: "Frank Herbert",
  page: 120,
  total_pages: 600,
  note: "Sand, politics and spice.",
};
const fallback = fallbackReading();

describe("fallbackReading", () => {
  it("is content/reading.ts, validated (what the page shows today)", () => {
    expect(fallback).toEqual(contentReading);
    // the fallback must be a real book, never a placeholder (see reading-source.ts)
    expect(fallback?.placeholder).toBe(false);
  });
  it("null if the content were ever invalid", () => {
    expect(fallbackReading({ title: "" })).toBeNull();
  });
});

describe("loadReading", () => {
  it("no DB configured → content/reading.ts, no fetch", async () => {
    const f = reply([ROW]);
    expect(await loadReading({ env: {}, fetchImpl: f, log: quiet })).toEqual({
      source: "fallback",
      reading: fallback,
      why: "config",
    });
    expect(f).not.toHaveBeenCalled();
  });

  it("reads the single row (id = 1) with explicit columns and maps it", async () => {
    const f = reply([ROW]);
    const r = await loadReading({ env, fetchImpl: f, log: quiet });
    expect(r).toEqual({
      source: "db",
      reading: {
        title: "Dune",
        author: "Frank Herbert",
        page: 120,
        pages: 600,
        note: "Sand, politics and spice.",
        placeholder: false,
      },
    });
    const u = new URL((f.mock.calls[0] as unknown as [string])[0]);
    expect(u.pathname).toBe("/rest/v1/reading");
    expect(u.searchParams.get("select")).toBe(READING_COLUMNS.join(","));
    expect(u.searchParams.get("id")).toBe("eq.1");
  });

  it("no row → fallback (empty)", async () => {
    expect(await loadReading({ env, fetchImpl: reply([]), log: quiet })).toEqual({
      source: "fallback",
      reading: fallback,
      why: "empty",
    });
  });

  it.each([
    ["HTTP 500", reply({ message: "x" }, 500)],
    [
      "network",
      vi.fn(async () => {
        throw new TypeError("fetch failed");
      }),
    ],
  ])("DB failure (%s) → fallback (error), logged without data", async (_n, f) => {
    const log = vi.fn();
    expect(await loadReading({ env, fetchImpl: f, log })).toEqual({
      source: "fallback",
      reading: fallback,
      why: "error",
    });
    expect(log).toHaveBeenCalledTimes(1);
    expect(String(log.mock.calls[0][0])).not.toMatch(/sb_secret|Dune/);
  });

  it.each([
    ["note over 240", { ...ROW, note: "x".repeat(241) }],
    ["page past the end", { ...ROW, page: 700 }],
    ["wrong type", { ...ROW, page: "120" }],
    ["missing column", { title: "Dune" }],
  ])("bad row (%s) → fallback (invalid)", async (_n, row) => {
    expect(await loadReading({ env, fetchImpl: reply([row]), log: quiet })).toEqual({
      source: "fallback",
      reading: fallback,
      why: "invalid",
    });
  });

  it("an explicit null fallback is respected", async () => {
    expect(await loadReading({ env: {}, fallback: null })).toEqual({
      source: "fallback",
      reading: null,
      why: "config",
    });
  });
});
