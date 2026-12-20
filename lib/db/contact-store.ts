import "server-only";
import { createHmac, randomUUID } from "node:crypto";
import type { ContactStore } from "@/lib/contact/process";
import { dbConfigured, dbInsert, dbUpdate, type DbDeps } from "./rest";

/**
 * Step 7: contact messages saved in `public.contact_message`
 * (supabase/migrations/20261220120000_init.sql, design/m8/ARCHITECTURE.md
 * "Step-7 seam"). Server only: it writes with the service key via rest.ts.
 *
 * Privacy: the raw IP is never sent to the database. Only
 * HMAC-SHA256(key = CONTACT_HASH_SALT, data = ipKey(ip)) as 64 lowercase hex chars,
 * which is exactly what the `ip_hash` CHECK accepts.
 *
 * No salt → no database for contact at all (contactDbConfig returns null):
 * `ip_hash` is NOT NULL and the rate limiter keys on it too, and an unsalted
 * SHA-256 of an IPv4 address can be reversed by trying all 2^32 of them. The
 * form then works exactly as before step 7 (email only, memory limiter).
 */

type Env = Record<string, string | undefined>;

export const USER_AGENT_MAX = 512;
const TEXT_MAX = 100; // resend_id and error_kind

/** The salt when the database can be used for contact, else null. */
export function contactDbConfig(env: Env = process.env): { salt: string } | null {
  const salt = env.CONTACT_HASH_SALT?.trim();
  if (!salt || !dbConfigured(env)) return null;
  return { salt };
}

/**
 * The rate-limit key for an IP. IPv4 stays as it is. IPv6 is cut to its /64
 * prefix (one home or phone usually gets a whole /64, so per-address keys
 * would let one sender rotate through billions of "IPs"), written as four
 * 4-digit hex groups + "::/64". IPv4-mapped IPv6 (::ffff:a.b.c.d, or the
 * hex form ::ffff:0102:0304) becomes the plain IPv4 address. Anything that
 * does not parse is returned unchanged (e.g. "unknown").
 */
export function ipKey(raw: string): string {
  let ip = raw.trim();
  if (!ip.includes(":")) return ip;
  ip = ip.replace(/^\[|\]$/g, "").replace(/%.*$/, "").toLowerCase();
  // a trailing dotted IPv4 (mapped or embedded) → two hex groups
  const v4 = /(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(ip);
  if (v4) {
    const b = v4.slice(1).map(Number);
    if (b.some((x) => x > 255)) return raw;
    const hex = (hi: number, lo: number) => ((hi << 8) | lo).toString(16);
    ip = ip.slice(0, v4.index) + `${hex(b[0], b[1])}:${hex(b[2], b[3])}`;
  }
  const halves = ip.split("::");
  if (halves.length > 2) return raw;
  const part = (h: string) => (h === "" ? [] : h.split(":"));
  const head = part(halves[0]);
  const tail = halves.length === 2 ? part(halves[1]) : [];
  const fill = 8 - head.length - tail.length;
  if (halves.length === 2 ? fill < 1 : fill !== 0) return raw;
  const groups = [...head, ...Array<string>(fill).fill("0"), ...tail];
  if (!groups.every((g) => /^[0-9a-f]{1,4}$/.test(g))) return raw;
  const n = groups.map((g) => parseInt(g, 16));
  if (n.slice(0, 5).every((x) => x === 0) && n[5] === 0xffff) {
    return [n[6] >> 8, n[6] & 255, n[7] >> 8, n[7] & 255].join(".");
  }
  return `${n
    .slice(0, 4)
    .map((x) => x.toString(16).padStart(4, "0"))
    .join(":")}::/64`;
}

/** HMAC-SHA256(key = salt, data = ipKey(ip)), lowercase hex (64 chars). */
export function hashIp(ip: string, salt: string): string {
  return createHmac("sha256", salt).update(ipKey(ip)).digest("hex");
}

/**
 * The User-Agent header cut to fit `user_agent` (≤ 512 code points): control
 * characters dropped (Postgres text cannot hold NUL), lone surrogates made
 * well-formed (Postgres rejects them in JSON), counted in code points like
 * char_length. Empty → null.
 */
export function cleanUserAgent(ua: string | null | undefined): string | null {
  if (!ua) return null;
  const clean = Array.from(ua.replace(/\p{Cc}+/gu, " ").toWellFormed().trim())
    .slice(0, USER_AGENT_MAX)
    .join("");
  return clean || null;
}

/** Cut to `max` code points (for the ≤ 100 text columns). */
const cap = (s: string, max = TEXT_MAX) => Array.from(s.toWellFormed()).slice(0, max).join("");

/**
 * A ContactStore for one request (it knows that request's IP hash and user
 * agent; the seam's interface stays as ARCHITECTURE.md has it).
 *
 * - record: inserts the row with an id made here (randomUUID), so nothing is
 *   read back. Throws on failure (processContact logs it and carries on with
 *   email only); the error says only the failure kind, never row contents.
 * - markDelivered: sets status `sent` + resend_id, or `failed` + error_kind.
 *   A row recorded as `spam` (a fast fill) keeps status `spam` when its
 *   email went out (it is in the inbox; the 30-day spam purge may go). If the
 *   email failed it becomes `failed`, so the purge can never delete a
 *   message that nobody received.
 */
export function contactStore(
  ctx: { ip: string; userAgent?: string | null },
  opts: { salt: string; deps?: DbDeps; newId?: () => string },
): ContactStore {
  const deps = opts.deps ?? {};
  const newId = opts.newId ?? randomUUID;
  const ipHash = hashIp(ctx.ip, opts.salt);
  const userAgent = cleanUserAgent(ctx.userAgent);
  const spamIds = new Set<string>();

  return {
    async record(msg, status) {
      const id = newId();
      const r = await dbInsert(
        "contact_message",
        {
          id,
          name: msg.name,
          email: msg.email,
          message: msg.message,
          status,
          ip_hash: ipHash,
          user_agent: userAgent,
        },
        deps,
      );
      if (!r.ok) throw new Error(`contact_message insert failed (${r.kind}${r.status ? ` ${r.status}` : ""})`);
      if (status === "spam") spamIds.add(id);
      return { id };
    },

    async markDelivered(id, outcome) {
      const keepSpam = spamIds.has(id);
      const values = outcome.ok
        ? { ...(keepSpam ? {} : { status: "sent" }), resend_id: cap(outcome.emailId), error_kind: null }
        : { status: "failed", error_kind: cap(outcome.kind) };
      const r = await dbUpdate("contact_message", values, { eq: { id } }, deps);
      if (!r.ok) throw new Error(`contact_message update failed (${r.kind}${r.status ? ` ${r.status}` : ""})`);
    },
  };
}
