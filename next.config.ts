import type { NextConfig } from "next";
import { caseStudySlugs } from "./lib/content/slugs";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // proxy.ts: unknown /work/<slug> → 404 status (a streamed page cannot change it).
  // Read once when the server starts: `next build` bakes it in; `next dev` re-reads
  // the files in the proxy itself, so this value only matters in production.
  env: { CASE_STUDY_SLUGS: caseStudySlugs().join(",") },
  partialPrefetching: true,
  images: {
    // AVIF first, WebP fallback (DESIGN.md §7.1, §10.2)
    formats: ["image/avif", "image/webp"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
