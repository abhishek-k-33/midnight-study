/**
 * The site's public origin, when it is known for sure: Vercel sets
 * VERCEL_PROJECT_PRODUCTION_URL (host only) on its builds. Elsewhere (local dev,
 * `next start` on a laptop) it is undefined, so no absolute canonical / og:url is
 * emitted rather than a wrong one pointing at localhost.
 */
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const SITE_URL: URL | undefined = host ? new URL(`https://${host}`) : undefined;
