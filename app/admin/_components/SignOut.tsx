import { signOutAction } from "@/lib/admin/actions";

/** Server: a plain form, so it works without JS. */
export function SignOut() {
  return (
    <form action={signOutAction} className="admin-signout">
      <button type="submit" className="pill">
        Sign out
      </button>
    </form>
  );
}
