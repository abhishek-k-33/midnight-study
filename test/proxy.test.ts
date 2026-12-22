import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { config, isCaseStudy, proxy, route, slugOf, wantsStudy } from "@/proxy";
import { STUDY_VIEW, VIEW_COOKIE } from "@/lib/view-choice";

describe("proxy: /work/<slug>", () => {
  const slugs = new Set(["visual-ci", "boardscan"]);

  it("decodes the slug", () => {
    expect(slugOf("/work/boardscan")).toBe("boardscan");
    expect(slugOf("/work/board%73can")).toBe("boardscan");
    expect(isCaseStudy("/work/board%73can", slugs)).toBe(true);
  });

  it("a broken %-escape is not a case study (404), never a thrown error (500)", () => {
    expect(slugOf("/work/%ZZ")).toBeNull();
    expect(() => isCaseStudy("/work/%ZZ", slugs)).not.toThrow();
    expect(isCaseStudy("/work/%ZZ", slugs)).toBe(false);
    expect(isCaseStudy("/work/%E0%A4%A", slugs)).toBe(false);
  });

  it("unknown slugs are not case studies", () => {
    expect(isCaseStudy("/work/nope", slugs)).toBe(false);
    expect(isCaseStudy("/work/", slugs)).toBe(false);
  });

  it("routes: canonical games through, other spellings redirect once, /work to the projects on /", () => {
    expect(route("/work/boardscan", slugs)).toEqual({ to: "next" });
    expect(route("/work/%62oardscan", slugs)).toEqual({ to: "redirect", path: "/work/boardscan" });
    expect(route("/work/board%73can", slugs)).toEqual({ to: "redirect", path: "/work/boardscan" });
    expect(route("/work", slugs)).toEqual({ to: "redirect", path: "/#q-work" });
    expect(route("/work/", slugs)).toEqual({ to: "redirect", path: "/#q-work" });
    expect(route("/work/nope", slugs)).toEqual({ to: "404" });
    expect(route("/work/%ZZ", slugs)).toEqual({ to: "404" });
  });
});

describe("proxy: /quick (the old plain page)", () => {
  it("routes /quick to / and leaves the home page and /study alone", () => {
    expect(route("/quick")).toEqual({ to: "redirect", path: "/" });
    expect(route("/quick/")).toEqual({ to: "redirect", path: "/" });
  });

  it("answers /quick with a 308 to / and keeps the query", async () => {
    const { NextRequest } = await import("next/server");
    const { proxy } = await import("@/proxy");
    const res = await proxy(new NextRequest("http://localhost:3000/quick"));
    expect(res?.status).toBe(308);
    expect(res?.headers.get("location")).toBe("http://localhost:3000/");
    const write = await proxy(new NextRequest("http://localhost:3000/quick?write"));
    // the query survives (Next may write a bare key as "write=")
    expect(write?.headers.get("location")).toMatch(/^http:\/\/localhost:3000\/\?write=?$/);
  });

  it("the matcher covers /quick, never /study, and / only under conditions", async () => {
    const { config } = await import("@/proxy");
    expect(config.matcher).toContain("/quick");
    expect(config.matcher).not.toContain("/");
    expect(config.matcher).not.toContain("/study");
  });
});

describe("proxy: /admin branch", () => {
  it("the matcher covers /admin and keeps /work", async () => {
    const { config } = await import("@/proxy");
    expect(config.matcher.filter((m) => typeof m === "string")).toEqual([
      "/quick",
      "/work",
      "/work/:slug",
      "/admin",
      "/admin/:path*",
    ]);
  });

  it("/admin requests get the admin headers; /work routing is unchanged", async () => {
    const { NextRequest } = await import("next/server");
    const { proxy } = await import("@/proxy");
    const admin = await proxy(new NextRequest("http://localhost:3000/admin"));
    expect(admin?.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    expect(admin?.headers.get("content-security-policy")).toBe("frame-ancestors 'none'");
    const work = await proxy(new NextRequest("http://localhost:3000/work"));
    expect(work?.status).toBe(308);
    expect(work?.headers.get("location")).toBe("http://localhost:3000/#q-work");
    expect(work?.headers.get("x-robots-tag")).toBeNull();
  });
});

describe("proxy: / for a returning Study visitor", () => {
  const load = { cookie: "a=1; ms_view=study", "sec-fetch-mode": "navigate", "sec-fetch-site": "none" };
  const req = (headers: Record<string, string> = load, path = "/", method = "GET") =>
    new NextRequest(`http://localhost:3000${path}`, { method, headers });

  it("a real page load goes to /study with a 307 nobody may cache", async () => {
    const res = await proxy(req());
    expect(res?.status).toBe(307);
    expect(res?.headers.get("location")).toBe("http://localhost:3000/study");
    expect(res?.headers.get("cache-control")).toBe("private, no-store");
    expect(res?.headers.get("vary")).toBe("Cookie");
  });

  it("a link from another site counts as a page load", () => {
    expect(wantsStudy(req({ ...load, "sec-fetch-site": "cross-site" }))).toBe(true);
  });

  it.each<Record<string, string>>([
    { "sec-purpose": "prefetch;prerender" },
    { "sec-purpose": "prefetch" },
    { purpose: "prefetch" },
    { "x-moz": "prefetch" },
  ])("a browser prefetch or prerender follows the same rule: %o", (extra) => {
    expect(wantsStudy(req({ ...load, ...extra }))).toBe(true);
    expect(wantsStudy(req({ "sec-fetch-mode": "navigate", ...extra }))).toBe(false);
  });

  it.each<[string, NextRequest]>([
    ["no cookie (first visit, crawler)", req({ "sec-fetch-mode": "navigate" })],
    ["another cookie value", req({ ...load, cookie: "ms_view=simple" })],
    ["a cookie whose name only ends the same", req({ ...load, cookie: "xms_view=study" })],
    ["no sec-fetch-mode", req({ cookie: load.cookie })],
    ["a fetch", req({ ...load, "sec-fetch-mode": "cors" })],
    ["the no-JS contact POST", req(load, "/", "POST")],
    ["HEAD", req(load, "/", "HEAD")],
    ["a query", req(load, "/?write")],
    ["a load started on this site (new tab)", req({ ...load, "sec-fetch-site": "same-origin" })],
    ["a router fetch", req({ ...load, rsc: "1" })],
    ["a router prefetch", req({ ...load, "next-router-prefetch": "1" })],
    ["a segment prefetch", req({ ...load, "next-router-segment-prefetch": "/_tree" })],
  ])("%s gets the page itself", async (_, request) => {
    expect(wantsStudy(request)).toBe(false);
    // undefined = straight through: no redirect and no 404 rewrite
    expect(await proxy(request)).toBeUndefined();
  });

  it("the cookie changes nothing on other paths", async () => {
    expect(wantsStudy(req(load, "/study"))).toBe(false);
    expect((await proxy(req(load, "/work")))?.headers.get("location")).toBe("http://localhost:3000/#q-work");
  });

  it("the matcher's literals agree with the cookie and skip router requests", () => {
    const home = config.matcher.find((m) => typeof m === "object");
    expect(home?.source).toBe("/");
    expect(home?.has).toContainEqual({ type: "cookie", key: VIEW_COOKIE, value: STUDY_VIEW });
    expect(home?.has).toContainEqual({ type: "header", key: "sec-fetch-mode", value: "navigate" });
    expect(home?.missing.map((m) => m.key)).toEqual([
      "rsc",
      "next-router-prefetch",
      "next-router-segment-prefetch",
    ]);
  });
});
