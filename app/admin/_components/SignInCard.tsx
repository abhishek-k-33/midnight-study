import { SIGN_IN_ERRORS, type SignInError } from "@/lib/admin/copy";

/**
 * Server: sign in with GitHub, a plain link to a GET route (works without JS).
 * `error` comes from a fixed set (lib/admin/copy.ts); nothing else is shown.
 */
export function SignInCard({ error }: { error: SignInError | null }) {
  const calm = error === "signed-out" || error === "ended";
  return (
    <section className="admin-card admin-card--narrow" aria-labelledby="admin-signin">
      <h2 id="admin-signin" className="admin-card__title">
        Sign in
      </h2>
      {error && (
        <p className={calm ? "admin-note" : "admin-note admin-note--bad"} role={calm ? "status" : "alert"}>
          {SIGN_IN_ERRORS[error]}
        </p>
      )}
      <p>This room is for the owner. Sign in with the GitHub account on the guest list.</p>
      <p>
        <a href="/admin/auth/login" className="pill pill--amber">
          Sign in with GitHub
        </a>
      </p>
    </section>
  );
}
