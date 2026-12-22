import type { MetadataRoute } from "next";
import { getContent } from "@/lib/content";
import { absoluteUrl } from "@/lib/site-url";

/**
 * /sitemap.xml: the plain home page, the room (/study) and every case study (the same list
 * as generateStaticParams in app/work/[slug]/page.tsx). /admin is private and
 * never listed (robots.ts disallows it; its layout sends noindex).
 *
 * No `lastModified: new Date()`: with Cache Components that would make the
 * sitemap render on every request (sitemap.md § Prerendering with Cache
 * Components). Without it this is a pure function of the content, prerendered
 * at build time.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const games = getContent()
    .projects.filter((p) => p.meta.caseStudy)
    .sort((a, b) => a.meta.gameNo - b.meta.gameNo);
  return [
    { url: absoluteUrl("/"), changeFrequency: "monthly", priority: 1 },
    { url: absoluteUrl("/study"), changeFrequency: "monthly", priority: 0.8 },
    ...games.map((p) => ({
      url: absoluteUrl(`/work/${p.meta.slug}`),
      changeFrequency: "yearly" as const,
      priority: 0.7,
    })),
  ];
}
