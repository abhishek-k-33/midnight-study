import { messageNotice, SIGN_IN_ERRORS, signInError } from "@/lib/admin/copy";
import { parseListParams } from "@/lib/admin/data";
import { getAdmin } from "@/lib/admin/session";
import { Dashboard } from "./Dashboard";
import { SignInCard } from "./SignInCard";
import { SignOut } from "./SignOut";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/**
 * Server: one admin check, then exactly one of the five states
 * (design/m7/ADMIN.md §2, §11). Rendered inside <Suspense> (reads cookies).
 */
export async function AdminGate({ searchParams }: { searchParams: SearchParams }) {
  const [admin, sp] = await Promise.all([getAdmin(), searchParams]);

  switch (admin.state) {
    case "off":
      return (
        <section className="admin-card admin-card--narrow" aria-labelledby="admin-off">
          <h2 id="admin-off" className="admin-card__title">
            Admin is off
          </h2>
          <p>The database isn&rsquo;t set up here, so there is nothing to sign in to.</p>
          <p className="admin-card__hint">
            Set SUPABASE_URL and SUPABASE_ANON_KEY on the server to turn it on.
          </p>
        </section>
      );
    case "signed-out":
      return <SignInCard error={signInError(sp.e)} />;
    case "not-admin":
      return (
        <section className="admin-card admin-card--narrow" aria-labelledby="admin-not-owner">
          <h2 id="admin-not-owner" className="admin-card__title">
            Not allowed
          </h2>
          <p>{SIGN_IN_ERRORS["not-admin"]}</p>
          <SignOut />
        </section>
      );
    case "error":
      return (
        <section className="admin-card admin-card--narrow" aria-labelledby="admin-error" role="alert">
          <h2 id="admin-error" className="admin-card__title">
            Something&rsquo;s in the way
          </h2>
          <p>
            {admin.why === "refresh" ? "Couldn't refresh your session. Reload." : SIGN_IN_ERRORS.network}
          </p>
          <p>
            <a href="/admin" className="admin-link">
              Reload
            </a>
          </p>
        </section>
      );
    case "admin":
      return <Dashboard token={admin.token} params={parseListParams(sp)} notice={messageNotice(sp.n)} />;
  }
}

/** Sign out in the header, only for a signed-in session. */
export async function HeaderSignOut() {
  const admin = await getAdmin();
  return admin.state === "admin" ? <SignOut /> : null;
}
