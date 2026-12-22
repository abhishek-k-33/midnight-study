import { describe, expect, it } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { getContent } from "@/lib/content";
import { caseStudySlugs } from "@/lib/content/slugs";
import { pageMetadata } from "@/lib/seo";
import { FALLBACK_SITE_URL, SITE_URL, resolveSiteUrl } from "@/lib/site-url";

const origin = SITE_URL.origin;

describe("sitemap.xml", () => {
  const urls = sitemap().map((e) => e.url);

  it("lists the home page, the room (/study) and every case study, nothing else", () => {
    const games = caseStudySlugs().map((s) => `${origin}/work/${s}`);
    expect(games.length).toBeGreaterThanOrEqual(1);
    expect(new Set(urls)).toEqual(new Set([`${origin}/`, `${origin}/study`, ...games]));
    expect(urls).toHaveLength(2 + games.length);
  });

  it('puts "/" first, /study at 0.8, and never the old /quick', () => {
    const entries = sitemap();
    expect(entries[0]).toMatchObject({ url: `${origin}/`, priority: 1 });
    expect(entries.find((e) => e.url === `${origin}/study`)?.priority).toBe(0.8);
    expect(urls.some((u) => u.endsWith("/quick"))).toBe(false);
  });

  it("never lists /admin or a project without a case study", () => {
    expect(urls.some((u) => u.includes("/admin"))).toBe(false);
    const noStudy = getContent().projects.filter((p) => !p.meta.caseStudy);
    for (const p of noStudy) expect(urls).not.toContain(`${origin}/work/${p.meta.slug}`);
  });

  it("uses absolute URLs on the one site origin", () => {
    for (const u of urls) expect(new URL(u).origin).toBe(origin);
  });
});

describe("robots.txt", () => {
  const r = robots();
  const rules = [r.rules].flat();

  it("allows everything but disallows /admin for every crawler", () => {
    expect(rules).toHaveLength(1);
    expect(rules[0]).toMatchObject({ userAgent: "*", allow: "/" });
    expect([rules[0].disallow].flat()).toContain("/admin");
  });

  it("points to the sitemap", () => {
    expect(r.sitemap).toBe(`${origin}/sitemap.xml`);
  });
});

describe("site URL", () => {
  it("prefers NEXT_PUBLIC_SITE_URL, then Vercel's production host, then the live URL", () => {
    expect(resolveSiteUrl("https://example.dev/", "x.vercel.app").href).toBe("https://example.dev/");
    expect(resolveSiteUrl(undefined, "x.vercel.app").href).toBe("https://x.vercel.app/");
    expect(resolveSiteUrl("", "").href).toBe(`${FALLBACK_SITE_URL}/`);
  });

  it("keeps only the origin and rejects a malformed value", () => {
    expect(resolveSiteUrl("https://example.dev/some/path?q=1").href).toBe("https://example.dev/");
    expect(() => resolveSiteUrl("not a url")).toThrow();
  });
});

describe("pageMetadata", () => {
  it("sets the canonical URL and a full share card for the page", () => {
    const m = pageMetadata({ path: "/study", title: "The Midnight Study", description: "The room." });
    expect(m.alternates?.canonical).toBe("/study");
    expect(m.openGraph).toMatchObject({
      url: "/study",
      title: "The Midnight Study · Abhishek Kushwah",
      description: "The room.",
    });
    expect(m.twitter).toMatchObject({
      card: "summary_large_image",
      title: "The Midnight Study · Abhishek Kushwah",
    });
  });

  it("does not set share images (each route's opengraph-image file would be overridden)", () => {
    const m = pageMetadata({ path: "/" });
    expect(m.openGraph && "images" in m.openGraph).toBe(false);
    expect(m.twitter && "images" in m.twitter).toBe(false);
  });
});

describe("nothing private in the share copy", () => {
  it("has no phone number, city, CGPA or private email", async () => {
    const { DEFAULT_DESCRIPTION, DEFAULT_TITLE, SITE_NAME } = await import("@/lib/seo");
    const text = [DEFAULT_DESCRIPTION, DEFAULT_TITLE, SITE_NAME].join(" ");
    expect(text).not.toMatch(/\+?\d[\d\s-]{8,}\d/);
    expect(text).not.toMatch(/cgpa|gpa/i);
    expect(text).not.toMatch(/@/);
  });
});
