/**
 * Fixed texts and links for /admin (design/m7/ADMIN.md §3, §11). Pure.
 *
 * `?e=` and `?n=` come from fixed sets: an unknown value shows nothing, and
 * nothing from Supabase (error_description etc.) is ever shown.
 */

export const SIGN_IN_ERRORS = {
  config: "Admin is off: the database isn't set up here.",
  denied: "Sign-in was cancelled.",
  expired: "That sign-in link expired. Try again.",
  "not-admin": "This account isn't the owner.",
  network: "Couldn't reach the database. Reload in a minute.",
  "signed-out": "You're signed out.",
  "signout-partial": "Signed out here, but couldn't end the session at Supabase. It ends by itself within an hour; sign in and out again to retry.",
  ended: "Your session has ended. Sign in again.",
} as const;
export type SignInError = keyof typeof SIGN_IN_ERRORS;

export function signInError(e: unknown): SignInError | null {
  const v = Array.isArray(e) ? e[0] : e;
  return typeof v === "string" && Object.hasOwn(SIGN_IN_ERRORS, v) ? (v as SignInError) : null;
}

/** Result of a mark read/unread form, carried in `?n=` after the redirect. */
export const MESSAGE_NOTICES = {
  read: "Marked as read.",
  unread: "Marked as unread.",
  missing: "That message wasn't found. It may have been deleted.",
  failed: "Not changed: the database refused it. Try again.",
} as const;
export type MessageNotice = keyof typeof MESSAGE_NOTICES;

export function messageNotice(n: unknown): MessageNotice | null {
  const v = Array.isArray(n) ? n[0] : n;
  return typeof v === "string" && Object.hasOwn(MESSAGE_NOTICES, v) ? (v as MessageNotice) : null;
}

/** `/admin?view=…&before=…&n=…` (defaults left out). */
export function adminHref(
  p: { view?: "inbox" | "spam"; before?: string; bid?: string; n?: MessageNotice; hash?: string } = {},
): string {
  const q = new URLSearchParams();
  if (p.view === "spam") q.set("view", "spam");
  if (p.before && p.bid) {
    q.set("before", p.before);
    q.set("bid", p.bid);
  }
  if (p.n) q.set("n", p.n);
  const s = q.toString();
  return `/admin${s ? `?${s}` : ""}${p.hash ? `#${p.hash}` : ""}`;
}
