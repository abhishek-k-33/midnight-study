import { NextResponse, type NextRequest } from "next/server";
import { caseStudySlugs } from "@/lib/content/slugs";
import { adminProxy, isAdminPath } from "@/lib/admin/proxy-session";
import { STUDY_VIEW, VIEW_COOKIE } from "@/lib/view-choice";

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
 *  - /quick (the old plain page): to "/", which is that page now;
 *  - /work (no game): to the projects on "/" (design/plain/PLAN.md);
 *  - a known game spelled another way (/work/%6Cedger-api, a trailing slash): one
 *    permanent redirect to its canonical URL, so there is never a duplicate page;
 *  - a known game: through; anything else: the 404 page.
 */
export function route(
  pathname: string,
  slugs: ReadonlySet<string> = SLUGS,
): { to: "next" } | { to: "redirect"; path: string } | { to: "404" } {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 1 && parts[0] === "quick") return { to: "redirect", path: "/" };
  if (parts.length === 1 && parts[0] === "work") return { to: "redirect", path: "/#q-work" };
  const slug = slugOf(pathname);
  if (parts.length !== 2 || slug === null || !slugs.has(slug)) return { to: "404" };
  if (pathname !== `/work/${slug}`) return { to: "redirect", path: `/work/${slug}` };
  return { to: "next" };
}

/** Next's own router requests (a link's data, not a page load). */
const ROUTER_HEADERS = ["rsc", "next-router-prefetch", "next-router-segment-prefetch"];

/**
 * "/" for a visitor who was in the Study last time: is this a real page load that
 * should go to /study? Everything else gets the simple page: first visits and
 * crawlers (no cookie), the no-JS contact POST, router fetches and prefetches, links
 * with a query, and page loads started from this site itself (a link to "/" opened in a
 * new tab): someone who picks "/" while on the site means "/".
 * The browser's own prefetch / prerender (sec-purpose) follows the same rule as a real
 * load: Chrome can show a prerendered "/" without asking again.
 */
export function wantsStudy(request: NextRequest): boolean {
  const h = request.headers;
  return (
    request.method === "GET" &&
    request.nextUrl.pathname === "/" &&
    request.nextUrl.search === "" &&
    request.cookies.get(VIEW_COOKIE)?.value === STUDY_VIEW &&
    h.get("sec-fetch-mode") === "navigate" &&
    h.get("sec-fetch-site") !== "same-origin" &&
    !ROUTER_HEADERS.some((name) => h.has(name))
  );
}

export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/") {
    if (!wantsStudy(request)) return;
    // Personal and temporary: no cache may keep it. The page itself is left as it is
    // (the same for everyone), so the browser can still reuse it for Back.
    const res = NextResponse.redirect(new URL("/study", request.url), 307);
    res.headers.set("Cache-Control", "private, no-store");
    res.headers.set("Vary", "Cookie");
    return res;
  }
  // /admin: session refresh + noindex/anti-framing headers only. It never
  // decides who is admin; the page and every Server Action check that
  // themselves (lib/admin/session.ts, design/m7/ADMIN.md §4–5).
  if (isAdminPath(request.nextUrl.pathname)) return adminProxy(request);
  const slugs = process.env.NODE_ENV === "development" ? new Set(caseStudySlugs()) : SLUGS;
  const r = route(request.nextUrl.pathname, slugs);
  if (r.to === "next") return;
  if (r.to === "redirect") {
    const to = new URL(r.path, request.url);
    // keep a query (e.g. /quick?write → /?write, the no-JS "write another" link)
    if (!to.search) to.search = new URL(request.url).search;
    return NextResponse.redirect(to, 308);
  }
  // a path no route matches: the router serves the not-found page with a 404 status
  // (also for a broken %-escape like /work/%ZZ, which would otherwise be a 500)
  return NextResponse.rewrite(new URL("/_no-such-game", request.url));
}

export const config = {
  matcher: [
    // "/" only with the cookie, on a page load: everyone else never waits for the proxy.
    // Next hides its router headers from the function, so they are checked here. Literals
    // only (Next reads this at build time); wantsStudy() has the full rule.
    {
      source: "/",
      has: [
        { type: "cookie", key: "ms_view", value: "study" },
        { type: "header", key: "sec-fetch-mode", value: "navigate" },
      ],
      missing: [
        { type: "header", key: "rsc" },
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "next-router-segment-prefetch" },
      ],
    },
    "/quick",
    "/work",
    "/work/:slug",
    "/admin",
    "/admin/:path*",
  ],
};
