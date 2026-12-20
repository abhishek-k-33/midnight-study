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

  it("routes: canonical games through, other spellings redirect once, /work to the board", () => {
    expect(route("/work/boardscan", slugs)).toEqual({ to: "next" });
    expect(route("/work/%62oardscan", slugs)).toEqual({ to: "redirect", path: "/work/boardscan" });
    expect(route("/work/board%73can", slugs)).toEqual({ to: "redirect", path: "/work/boardscan" });
    expect(route("/work", slugs)).toEqual({ to: "redirect", path: "/#work" });
    expect(route("/work/", slugs)).toEqual({ to: "redirect", path: "/#work" });
    expect(route("/work/nope", slugs)).toEqual({ to: "404" });
    expect(route("/work/%ZZ", slugs)).toEqual({ to: "404" });
  });
});

describe("proxy: /admin branch", () => {
  it("the matcher covers /admin and keeps /work", async () => {
    const { config } = await import("@/proxy");
    expect(config.matcher).toEqual(["/work", "/work/:slug", "/admin", "/admin/:path*"]);
  });

  it("/admin requests get the admin headers; /work routing is unchanged", async () => {
    const { NextRequest } = await import("next/server");
    const { proxy } = await import("@/proxy");
    const admin = await proxy(new NextRequest("http://localhost:3000/admin"));
    expect(admin?.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    expect(admin?.headers.get("content-security-policy")).toBe("frame-ancestors 'none'");
    const work = await proxy(new NextRequest("http://localhost:3000/work"));
    expect(work?.status).toBe(308);
    expect(work?.headers.get("location")).toBe("http://localhost:3000/#work");
    expect(work?.headers.get("x-robots-tag")).toBeNull();
  });
});
