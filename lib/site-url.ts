/**
 * The site's public origin: the ONE place it is decided. Canonical links, og:url,
 * the sitemap, robots.txt and the share images all read it from here.
 *
 *  1. NEXT_PUBLIC_SITE_URL, when set (e.g. "https://abhishek.dev" once a custom
 *     domain is added in Vercel's project settings);
 *  2. else VERCEL_PROJECT_PRODUCTION_URL (host only), which Vercel sets on every
 *     build to the project's production domain, also on preview builds, so a
 *     preview never claims to be the canonical page;
 *  3. else the live Vercel URL, so a local `next build` / `next start` still
 *     points at the real site and never at localhost.
 */
export const FALLBACK_SITE_URL = "https://midnight-study-five.vercel.app";

/** Pure, for the tests: an origin URL from the two env values. Throws on a bad value. */
export function resolveSiteUrl(explicit?: string, vercelHost?: string): URL {
  const raw = explicit?.trim() || (vercelHost?.trim() ? `https://${vercelHost.trim()}` : FALLBACK_SITE_URL);
  const url = new URL(raw); // a malformed NEXT_PUBLIC_SITE_URL fails the build, loudly
  return new URL(url.origin);
}

export const SITE_URL: URL = resolveSiteUrl(
  process.env.NEXT_PUBLIC_SITE_URL,
  process.env.VERCEL_PROJECT_PRODUCTION_URL,
);

/** "https://…/work/visual-ci" from "/work/visual-ci". */
export const absoluteUrl = (path: string): string => new URL(path, SITE_URL).toString();
