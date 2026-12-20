import { Suspense } from "react";
import { SkipLink } from "@/components/chrome/SkipLink";
import { AdminGate, HeaderSignOut } from "./_components/AdminGate";

/**
 * /admin: one dynamic page (design/m7/ADMIN.md §2).
 *
 * The header text is static (prerendered shell); everything that reads the
 * session cookies sits inside <Suspense>, as Cache Components requires
 * (docs: functions/cookies.md "Good to know"; guides/authentication-with-
 * cache-components.md Step 2). Both boundaries call getAdmin(), which
 * React.cache runs once per request.
 * `instant = false`: this page renders per request, so it is exempt from
 * instant-navigation validation (docs: messages/blocking-prerender-runtime.md
 * "Allow blocking route").
 * Never redirect() in here: once the body streams the status can't change, so
 * sign-in / not-allowed render inline. Redirects live in the route handlers
 * and Server Actions only.
 */
export const instant = false;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function AdminPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <SkipLink />
      <header className="admin-header frame">
        <div>
          <p className="label admin-header__kicker">The Midnight Study · Admin</p>
          <h1 className="admin-header__title">The study, after hours</h1>
        </div>
        <Suspense fallback={null}>
          <HeaderSignOut />
        </Suspense>
      </header>
      <main id="content" tabIndex={-1} className="admin-main frame">
        <Suspense
          fallback={
            <p className="admin-loading" role="status">
              Checking who you are…
            </p>
          }
        >
          <AdminGate searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}
