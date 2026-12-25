import { describe, expect, it, vi } from "vitest";
import { cleanUserAgent, contactDbConfig, contactStore, hashIp, ipKey, USER_AGENT_MAX } from "./contact-store";

const SECRET = "sb_secret_TEST_ONLY_not_a_real_key";
const env = { SUPABASE_URL: "https://abcd1234.supabase.co", SUPABASE_SERVICE_ROLE_KEY: SECRET };
const SALT = "test-salt-not-real-0123456789abcdef";
const IP = "203.0.113.77";
const ID = "11111111-2222-4333-8444-555555555555";

type Call = [string, RequestInit];
const reply = (status = 201) =>
  vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async () => new Response(null, { status }));
const call = (f: ReturnType<typeof vi.fn>, i = 0) => f.mock.calls[i] as unknown as Call;
const bodyOf = (f: ReturnType<typeof vi.fn>, i = 0) => JSON.parse(call(f, i)[1].body as string);

const msg = { name: "Ada Lovelace", email: "ada@example.com", message: "Hello there, friend." };
const make = (f: ReturnType<typeof reply>, userAgent: string | null = "Mozilla/5.0 Test") =>
  contactStore({ ip: IP, userAgent }, { salt: SALT, deps: { env, fetchImpl: f }, newId: () => ID });

// The CHECKs in supabase/migrations/20261220120000_init.sql, as code.
const STATUSES = ["received", "sent", "failed", "spam"];
const cp = (s: string) => Array.from(s).length;
function checkInsertRow(r: Record<string, unknown>) {
  expect(Object.keys(r).sort()).toEqual(["email", "id", "ip_hash", "message", "name", "status", "user_agent"]);
  const name = r.name as string, email = r.email as string, message = r.message as string;
  expect(cp(name)).toBeGreaterThanOrEqual(1);
  expect(cp(name)).toBeLessThanOrEqual(80);
  expect(name).not.toMatch(/\p{Cc}/u);
  expect(cp(email)).toBeGreaterThanOrEqual(3);
  expect(cp(email)).toBeLessThanOrEqual(254);
  expect(email).not.toMatch(/[\s\p{Cc}]/u);
  expect(email.indexOf("@")).toBeGreaterThan(0);
  expect(cp(message)).toBeGreaterThanOrEqual(5);
  expect(cp(message)).toBeLessThanOrEqual(4000);
  expect(STATUSES).toContain(r.status);
  expect(r.ip_hash).toMatch(/^[0-9a-f]{64}$/);
  if (r.user_agent !== null) expect(cp(r.user_agent as string)).toBeLessThanOrEqual(512);
}

describe("hashIp", () => {
  it("is HMAC-SHA256 hex (RFC 4231 test case 2)", () => {
    expect(hashIp("what do ya want for nothing?", "Jefe")).toBe(
      "5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843",
    );
  });
  it("depends on the salt and fits the ip_hash CHECK", () => {
    expect(hashIp(IP, SALT)).toMatch(/^[0-9a-f]{64}$/);
    expect(hashIp(IP, SALT)).not.toBe(hashIp(IP, SALT + "x"));
  });
});

describe("ipKey (what gets hashed)", () => {
  it("keeps IPv4 and non-IPs as they are", () => {
    expect(ipKey("203.0.113.7")).toBe("203.0.113.7");
    expect(ipKey(" 203.0.113.7 ")).toBe("203.0.113.7");
    expect(ipKey("unknown")).toBe("unknown");
  });
  it("cuts IPv6 to its /64, in one canonical form", () => {
    const k = "2001:0db8:85a3:0000::/64";
    expect(ipKey("2001:db8:85a3::8a2e:370:7334")).toBe(k);
    expect(ipKey("2001:0DB8:85A3:0000:0000:8A2E:0370:7334")).toBe(k);
    expect(ipKey("2001:db8:85a3:0:ffff:ffff:ffff:ffff")).toBe(k);
    expect(ipKey("[2001:db8:85a3::1]")).toBe(k);
    expect(ipKey("2001:db8:85a3::1%eth0")).toBe(k);
    expect(ipKey("::1")).toBe("0000:0000:0000:0000::/64");
    expect(ipKey("2001:db8::")).toBe("2001:0db8:0000:0000::/64");
    expect(ipKey("64:ff9b::192.0.2.1")).toBe("0064:ff9b:0000:0000::/64");
  });
  it("IPv4-mapped IPv6 stays IPv4", () => {
    expect(ipKey("::ffff:198.51.100.9")).toBe("198.51.100.9");
    expect(ipKey("::FFFF:198.51.100.9")).toBe("198.51.100.9");
    expect(ipKey("::ffff:c633:6409")).toBe("198.51.100.9");
    expect(ipKey("0:0:0:0:0:ffff:198.51.100.9")).toBe("198.51.100.9");
  });
  it("leaves malformed input unchanged", () => {
    for (const bad of ["1::2::3", "1:2:3:4:5:6:7:8:9", "1:2:3", "2001:db8::zzzz", "::ffff:1.2.3.999", "1:2:3:4:5:6:7::8:9"])
      expect(ipKey(bad)).toBe(bad);
  });
  it("hashIp hashes the key: two addresses in one /64 share a hash, mapped = plain IPv4", () => {
    expect(hashIp("2001:db8:1:2::a", SALT)).toBe(hashIp("2001:db8:1:2:ffff::b", SALT));
    expect(hashIp("2001:db8:1:2::a", SALT)).not.toBe(hashIp("2001:db8:1:3::a", SALT));
    expect(hashIp("::ffff:203.0.113.77", SALT)).toBe(hashIp(IP, SALT));
  });
});

describe("contactDbConfig", () => {
  it("needs the database AND a salt", () => {
    expect(contactDbConfig({ ...env, CONTACT_HASH_SALT: SALT })).toEqual({ salt: SALT });
    expect(contactDbConfig({ ...env, CONTACT_HASH_SALT: "  " })).toBeNull();
    expect(contactDbConfig(env)).toBeNull();
    expect(contactDbConfig({ CONTACT_HASH_SALT: SALT })).toBeNull();
  });
});

describe("cleanUserAgent", () => {
  it("caps to 512 code points, drops control characters, keeps it well-formed", () => {
    expect(cleanUserAgent(null)).toBeNull();
    expect(cleanUserAgent("   ")).toBeNull();
    expect(cleanUserAgent("a\u0000b\nc")).toBe("a b c");
    const long = cleanUserAgent("\u{1F600}".repeat(600))!;
    expect(Array.from(long)).toHaveLength(USER_AGENT_MAX);
    expect(long.isWellFormed()).toBe(true);
    expect(cleanUserAgent("x\uD800y")!.isWellFormed()).toBe(true);
  });
});

describe("contactStore.record", () => {
  it("POSTs one contact_message row (return=minimal) that passes every CHECK, and returns its id", async () => {
    const f = reply(201);
    expect(await make(f).record(msg, "received")).toEqual({ id: ID });
    const [url, init] = call(f);
    expect(url).toBe("https://abcd1234.supabase.co/rest/v1/contact_message");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>).prefer).toBe("return=minimal");
    const row = bodyOf(f);
    checkInsertRow(row);
    expect(row).toEqual({
      id: ID,
      ...msg,
      status: "received",
      ip_hash: hashIp(IP, SALT),
      user_agent: "Mozilla/5.0 Test",
    });
  });

  it("limit-size messages still pass the CHECKs (5 emoji = 10 zod units; 4000 chars)", async () => {
    const f = reply(201);
    const s = make(f);
    await s.record({ ...msg, name: "n".repeat(80), message: "\u{1F600}".repeat(5) }, "received");
    await s.record({ ...msg, message: "m".repeat(4000) }, "spam");
    checkInsertRow(bodyOf(f, 0));
    checkInsertRow(bodyOf(f, 1));
    expect(bodyOf(f, 1).status).toBe("spam");
  });

  it("never sends the raw IP (URL, headers or body)", async () => {
    const f = reply(201);
    const s = make(f);
    await s.record(msg, "received");
    await s.markDelivered(ID, { ok: true, emailId: "em_1" });
    for (const [url, init] of f.mock.calls as unknown as Call[]) {
      expect(url).not.toContain(IP);
      expect(JSON.stringify(init.headers)).not.toContain(IP);
      expect(String(init.body)).not.toContain(IP);
    }
  });

  it("no user agent → null", async () => {
    const f = reply(201);
    await make(f, null).record(msg, "received");
    expect(bodyOf(f).user_agent).toBeNull();
  });

  it("a failed insert throws with only the kind (no row contents)", async () => {
    const f = reply(400);
    const err = await make(f).record(msg, "received").catch((e: Error) => e);
    expect(err).toBeInstanceOf(Error);
    expect((err as Error).message).toBe("contact_message insert failed (http 400)");
    expect((err as Error).message).not.toContain("ada@");
  });
});

describe("contactStore.markDelivered", () => {
  it("success → PATCH ?id=eq.<id> with status sent + resend_id", async () => {
    const f = reply(204);
    const s = make(f);
    await s.record(msg, "received");
    await s.markDelivered(ID, { ok: true, emailId: "em_123" });
    const [url, init] = call(f, 1);
    const u = new URL(url);
    expect(u.pathname).toBe("/rest/v1/contact_message");
    expect(u.searchParams.get("id")).toBe(`eq.${ID}`);
    expect(init.method).toBe("PATCH");
    expect(bodyOf(f, 1)).toEqual({ status: "sent", resend_id: "em_123", error_kind: null });
  });

  it("failure → status failed + error_kind (capped to 100)", async () => {
    const f = reply(204);
    const s = make(f);
    await s.record(msg, "received");
    await s.markDelivered(ID, { ok: false, kind: "upstream" });
    expect(bodyOf(f, 1)).toEqual({ status: "failed", error_kind: "upstream" });
    await s.markDelivered(ID, { ok: false, kind: "k".repeat(300) });
    expect(bodyOf(f, 2).error_kind).toHaveLength(100);
  });

  it("a row stored as spam keeps status spam when the email went out", async () => {
    const f = reply(204);
    const s = make(f);
    await s.record({ ...msg, maybeSpam: true }, "spam");
    await s.markDelivered(ID, { ok: true, emailId: "em_9" });
    expect(bodyOf(f, 1)).toEqual({ resend_id: "em_9", error_kind: null });
  });

  it("a spam row whose email failed becomes failed (the spam purge must not delete it)", async () => {
    const f = reply(204);
    const s = make(f);
    await s.record({ ...msg, maybeSpam: true }, "spam");
    await s.markDelivered(ID, { ok: false, kind: "quota" });
    expect(bodyOf(f, 1)).toEqual({ status: "failed", error_kind: "quota" });
  });

  it("a failed update throws (processContact ignores it)", async () => {
    const f = reply(500);
    await expect(make(f).markDelivered(ID, { ok: true, emailId: "x" })).rejects.toThrow(
      "contact_message update failed (http 500)",
    );
  });
});
