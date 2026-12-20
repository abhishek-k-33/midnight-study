import { afterEach, describe, expect, it, vi } from "vitest";
import { emailBody, idempotencyKey, pretendDeliverer, RESEND_URL, resendDeliverer, USER_AGENT } from "./deliver";

const msg = { name: "Ada", email: "ada@example.com", message: "Hello there, friend." };
const cfg = { apiKey: "re_test", to: "owner@example.com", from: "Portfolio <onboarding@resend.dev>" };
const quiet = { error: vi.fn(), info: vi.fn() };
const reply = (status: number, body: unknown) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }));

afterEach(() => vi.unstubAllGlobals());

describe("Resend deliverer", () => {
  it("posts the email: URL, headers, JSON body (text only, reply-to the visitor)", async () => {
    const f = reply(200, { id: "em_1" });
    vi.stubGlobal("fetch", f);
    const r = await resendDeliverer(cfg, { log: quiet }).send(msg);
    expect(r).toEqual({ ok: true, id: "em_1" });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(RESEND_URL);
    expect(init.method).toBe("POST");
    const h = init.headers as Record<string, string>;
    expect(h.Authorization).toBe("Bearer re_test");
    expect(h["User-Agent"]).toBe(USER_AGENT);
    expect(h["Idempotency-Key"]).toBe(idempotencyKey(init.body as string));
    expect(h["Idempotency-Key"]).toMatch(/^contact-[0-9a-f]{32}$/);
    const body = JSON.parse(init.body as string);
    expect(body).toMatchObject({ from: cfg.from, to: [cfg.to], reply_to: msg.email, subject: "Portfolio: Ada" });
    expect(body.text).toContain(msg.message);
    expect(body.html).toBeUndefined();
  });
  it("the idempotency key covers the whole body: stable for the same email, new for any change", () => {
    const key = (c = cfg, m: typeof msg & { maybeSpam?: true } = msg) => idempotencyKey(emailBody(c, m));
    expect(key()).toBe(key({ ...cfg }, { ...msg }));
    for (const other of [
      key(cfg, { ...msg, message: "Other words here." }),
      key(cfg, { ...msg, name: "Bea" }),
      key(cfg, { ...msg, email: "bea@example.com" }),
      key(cfg, { ...msg, maybeSpam: true }),
      key({ ...cfg, to: "else@example.com" }),
      key({ ...cfg, from: "Other <a@b.dev>" }),
    ])
      expect(other).not.toBe(key());
  });
  it('a fast-filled message gets the "[maybe spam] " subject prefix', async () => {
    const f = reply(200, { id: "x" });
    vi.stubGlobal("fetch", f);
    await resendDeliverer(cfg, { log: quiet }).send({ ...msg, maybeSpam: true });
    const body = JSON.parse((f.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(body.subject).toBe("[maybe spam] Portfolio: Ada");
  });
  it("409 concurrent (the same email is already being sent) → treated as sent", async () => {
    vi.stubGlobal(
      "fetch",
      reply(409, { name: "concurrent_idempotent_requests", message: "Same idempotency key used while original request is still in progress." }),
    );
    expect(await resendDeliverer(cfg, { log: quiet }).send(msg)).toEqual({ ok: true, id: "concurrent" });
  });
  it("409 with a different body for the same key → rejected", async () => {
    vi.stubGlobal(
      "fetch",
      reply(409, { name: "invalid_idempotent_request", message: "Same idempotency key used with a different request payload." }),
    );
    expect(await resendDeliverer(cfg, { log: quiet }).send(msg)).toEqual({ ok: false, kind: "rejected" });
  });
  it("the subject never carries a newline", async () => {
    const f = reply(200, { id: "x" });
    vi.stubGlobal("fetch", f);
    await resendDeliverer(cfg, { log: quiet }).send({ ...msg, name: "Ada\nBcc: x" });
    const body = JSON.parse((f.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(body.subject).not.toMatch(/[\r\n]/);
  });
  it.each([
    [403, "rejected"],
    [422, "rejected"],
    [429, "quota"],
    [500, "upstream"],
    [503, "upstream"],
  ] as const)("HTTP %i → %s", async (status, kind) => {
    vi.stubGlobal("fetch", reply(status, { message: "nope" }));
    expect(await resendDeliverer(cfg, { log: quiet }).send(msg)).toEqual({ ok: false, kind });
  });
  it("a network error → upstream; a timeout → timeout", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("fetch failed"))));
    expect(await resendDeliverer(cfg, { log: quiet }).send(msg)).toEqual({ ok: false, kind: "upstream" });
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new DOMException("timed out", "TimeoutError"))));
    expect(await resendDeliverer(cfg, { log: quiet }).send(msg)).toEqual({ ok: false, kind: "timeout" });
  });
  it("never logs the API key, on any outcome (default console logger)", async () => {
    const spies = (["log", "info", "warn", "error", "debug"] as const).map((k) => vi.spyOn(console, k).mockImplementation(() => {}));
    try {
      const outcomes = [
        reply(200, { id: "em_1" }),
        reply(403, { message: "You can only send testing emails to your own email address" }),
        reply(409, { name: "concurrent_idempotent_requests", message: "in progress" }),
        reply(409, { name: "invalid_idempotent_request", message: "different payload" }),
        reply(429, { message: "slow down" }),
        reply(500, { message: "boom" }),
        vi.fn(async () => Promise.reject(new TypeError("fetch failed"))),
        vi.fn(async () => Promise.reject(new DOMException("timed out", "TimeoutError"))),
      ];
      for (const f of outcomes) {
        vi.stubGlobal("fetch", f);
        await resendDeliverer(cfg).send(msg);
      }
      const logged = spies.flatMap((s) => s.mock.calls);
      expect(logged.length).toBeGreaterThan(0);
      expect(JSON.stringify(logged)).not.toContain(cfg.apiKey);
    } finally {
      for (const s of spies) s.mockRestore();
    }
  });
});

describe("pretend deliverer", () => {
  it("sends nothing, counts up, logs only the shape on previews", async () => {
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    const log = { error: vi.fn(), info: vi.fn() };
    const d = pretendDeliverer({ full: false, log });
    expect(await d.send(msg)).toEqual({ ok: true, id: "pretend-1" });
    expect(await d.send(msg)).toEqual({ ok: true, id: "pretend-2" });
    expect(f).not.toHaveBeenCalled();
    expect(JSON.stringify(log.info.mock.calls)).not.toContain(msg.message);
    expect(JSON.stringify(log.info.mock.calls)).toContain("example.com");
  });
});
