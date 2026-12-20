"use server";

import { updateTag } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { READING_CACHE_TAG } from "@/lib/db/reading";
import { dbConfigured } from "@/lib/db/rest";
import { CHESS_CACHE_TAG } from "@/lib/live/chess";
import { loadChessRapid } from "@/lib/live/chesscom";
import { formatAge } from "@/lib/live/snapshot";
import { authConfig } from "./config";
import { expiredCookieOptions, isSecure, names, PKCE_PATH, SESSION_PATH } from "./cookies";
import { adminHref, type MessageNotice } from "./copy";
import { parseListParams, saveReading, setRead } from "./data";
import { logout } from "./gotrue";
import { parseReadingForm } from "./reading-form";
import type { ChessState, ReadingState } from "./states";
import { requireAdmin } from "./session";

/**
 * The /admin Server Actions (design/m7/ADMIN.md §2, §8, §9). Each one checks
 * admin itself through requireAdmin() (a page check does not cover actions:
 * docs/app/guides/data-security.md "Authentication and authorization"), and
 * redirects to /admin when the caller is not admin.
 * All work without JS: plain <form action> posts.
 */

const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v : "";
};

/** Mark one message read or unread, then back to the same list view. */
export async function markReadAction(formData: FormData): Promise<void> {
  const token = await requireAdmin();
  const id = str(formData, "id");
  const read = str(formData, "read") === "1";
  const params = parseListParams({ view: str(formData, "view"), before: str(formData, "before") });
  const r = await setRead(token, id, read);
  const n: MessageNotice = r.ok ? (read ? "read" : "unread") : r.why === "not-found" ? "missing" : "failed";
  redirect(adminHref({ ...params, n, hash: r.ok || r.why === "db" ? `m-${id}` : "messages" }));
}

/** Save the "Currently reading" book; the site shows it on the next request. */
export async function saveReadingAction(prev: ReadingState, formData: FormData): Promise<ReadingState> {
  const token = await requireAdmin();
  const n = (prev?.n ?? 0) + 1;
  const parsed = parseReadingForm(formData);
  if (!parsed.ok) return { status: "invalid", errors: parsed.errors, values: parsed.values, n };
  const r = await saveReading(token, parsed.data);
  if (!r.ok) {
    console.warn(`[admin] reading save: ${r.kind}${r.status ? ` ${r.status}` : ""}`);
    return { status: "error", values: parsed.values, n };
  }
  updateTag(READING_CACHE_TAG);
  return { status: "saved", values: parsed.values, n };
}

/** Fetch Chess.com now, write the snapshot, and refresh the site's cache. */
export async function refreshChessAction(prev: ChessState): Promise<ChessState> {
  await requireAdmin();
  const n = (prev?.n ?? 0) + 1;
  if (!dbConfigured()) return { status: "off", n };
  const live = await loadChessRapid();
  // Only a new live value is worth a fresh render of the public pages: on a
  // failure the cached value is already the last good one, and invalidating
  // it would make the next visitor wait on a Chess.com that is down.
  if (live.state === "live") updateTag(CHESS_CACHE_TAG);
  if (live.state === "empty") return { status: "empty", reason: live.reason, checkedAt: live.checkedAt, n };
  return {
    status: live.state,
    rating: live.value.rating,
    games: live.value.games,
    fetchedAt: live.fetchedAt,
    checkedAt: live.checkedAt,
    ...(live.state === "stale" ? { reason: live.reason, age: formatAge(live.fetchedAt, live.checkedAt) } : {}),
    n,
  };
}

/**
 * Sign out: end this device's Supabase session (errors ignored), delete all
 * three cookies, back to /admin. Needs only the cookie, not an admin check.
 */
export async function signOutAction(): Promise<void> {
  const jar = await cookies();
  const secure = isSecure();
  const c = names(secure);
  const at = jar.get(c.at)?.value;
  const cfg = authConfig();
  if (cfg && at) {
    const r = await logout(cfg, at, "local");
    if (!r.ok) console.warn(`[admin] sign out: ${r.kind}${r.status ? ` ${r.status}` : ""}`);
  }
  jar.set(c.at, "", expiredCookieOptions(secure, SESSION_PATH));
  jar.set(c.rt, "", expiredCookieOptions(secure, SESSION_PATH));
  jar.set(c.pkce, "", expiredCookieOptions(secure, PKCE_PATH));
  redirect("/admin?e=signed-out");
}
