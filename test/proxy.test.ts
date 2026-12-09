import { describe, expect, it } from "vitest";
import { isCaseStudy, route, slugOf } from "@/proxy";

describe("proxy: /work/<slug>", () => {
  const slugs = new Set(["visual-regression-testing", "tiny-timer"]);

  it("decodes the slug", () => {
    expect(slugOf("/work/tiny-timer")).toBe("tiny-timer");
    expect(slugOf("/work/tiny%2Dtimer")).toBe("tiny-timer");
    expect(isCaseStudy("/work/tiny%2Dtimer", slugs)).toBe(true);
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
    expect(route("/work/tiny-timer", slugs)).toEqual({ to: "next" });
    expect(route("/work/%74iny-timer", slugs)).toEqual({ to: "redirect", path: "/work/tiny-timer" });
    expect(route("/work/tiny%2Dtimer", slugs)).toEqual({ to: "redirect", path: "/work/tiny-timer" });
    expect(route("/work", slugs)).toEqual({ to: "redirect", path: "/#work" });
    expect(route("/work/", slugs)).toEqual({ to: "redirect", path: "/#work" });
    expect(route("/work/nope", slugs)).toEqual({ to: "404" });
    expect(route("/work/%ZZ", slugs)).toEqual({ to: "404" });
  });
});
