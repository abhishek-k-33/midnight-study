import { describe, expect, it } from "vitest";
import { isCaseStudy, route, slugOf } from "@/proxy";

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

  it("the matcher covers /quick but never / or /study (they are not proxied)", async () => {
    const { config } = await import("@/proxy");
    expect(config.matcher).toContain("/quick");
    expect(config.matcher).not.toContain("/");
    expect(config.matcher).not.toContain("/study");
  });
});

describe("proxy: /admin branch", () => {
  it("the matcher covers /admin and keeps /work", async () => {
    const { config } = await import("@/proxy");
    expect(config.matcher).toEqual(["/quick", "/work", "/work/:slug", "/admin", "/admin/:path*"]);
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
