import { NextResponse, type NextRequest } from "next/server";
import { caseStudySlugs } from "@/lib/content/slugs";
import { adminProxy, isAdminPath } from "@/lib/admin/proxy-session";

/**
 * Case studies: an unknown /work/<slug> gets a real 404 status. With Cache
 * Components the page streams after its shell, so `notFound()` inside it can only
 * render the not-found UI (with noindex) under a 200. The list is built from
 * content/projects when the server starts (next.config.ts → lib/content/slugs.ts).
 * In development the files are read again on each request (the proxy runs on
 * Node.js), so a new or renamed case study works without restarting `next dev`.
 */
const SLUGS = new Set((process.env.CASE_STUDY_SLUGS ?? "").split(",").filter(Boolean));

/** The slug of a /work/<slug> path, decoded; null when it is not valid %-encoding. */
export function slugOf(pathname: string): string | null {
  try {
    return decodeURIComponent(pathname.split("/")[2] ?? "");
  } catch {
    return null;
  }
}

/** Is this a case study that exists? (exported for the tests) */
export const isCaseStudy = (pathname: string, slugs: ReadonlySet<string> = SLUGS) => {
  const slug = slugOf(pathname);
  return slug !== null && slugs.has(slug);
};

/**
 * What the proxy does with a path (pure, for the tests):
 *  - /work (no game): to the board in the room;
 *  - a known game spelled another way (/work/%6Cedger-api, a trailing slash): one
 *    permanent redirect to its canonical URL, so there is never a duplicate page;
 *  - a known game: through; anything else: the 404 page.
 */
export function route(
  pathname: string,
  slugs: ReadonlySet<string> = SLUGS,
): { to: "next" } | { to: "redirect"; path: string } | { to: "404" } {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 1 && parts[0] === "work") return { to: "redirect", path: "/#work" };
  const slug = slugOf(pathname);
  if (parts.length !== 2 || slug === null || !slugs.has(slug)) return { to: "404" };
  if (pathname !== `/work/${slug}`) return { to: "redirect", path: `/work/${slug}` };
  return { to: "next" };
}

export function proxy(request: NextRequest) {
  // /admin: session refresh + noindex/anti-framing headers only. It never
  // decides who is admin; the page and every Server Action check that
  // themselves (lib/admin/session.ts, design/m7/ADMIN.md §4–5).
  if (isAdminPath(request.nextUrl.pathname)) return adminProxy(request);
  const slugs = process.env.NODE_ENV === "development" ? new Set(caseStudySlugs()) : SLUGS;
  const r = route(request.nextUrl.pathname, slugs);
  if (r.to === "next") return;
  if (r.to === "redirect") return NextResponse.redirect(new URL(r.path, request.url), 308);
  // a path no route matches: the router serves the not-found page with a 404 status
  // (also for a broken %-escape like /work/%ZZ, which would otherwise be a 500)
  return NextResponse.rewrite(new URL("/_no-such-game", request.url));
}

export const config = {
  matcher: ["/work", "/work/:slug", "/admin", "/admin/:path*"],
};
