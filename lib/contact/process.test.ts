import { describe, expect, it, vi } from "vitest";
import type { ContactDeliverer } from "./deliver";
import { processContact, type ContactDeps, type ContactStore } from "./process";
import { memoryLimiter } from "./rate-limit";
import { HONEYPOT } from "./spam";

const good = { name: "Ada", email: "ada@example.com", message: "Hello there, friend.", elapsed: "5000", [HONEYPOT]: "" };
const fd = (o: Record<string, string> = good) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};
const log = { warn: vi.fn(), error: vi.fn() };
const sender = (ok = true): ContactDeliverer & { send: ReturnType<typeof vi.fn> } => ({
  send: vi.fn(async () => (ok ? { ok: true as const, id: "em_1" } : { ok: false as const, kind: "upstream" as const })),
});
const deps = (o: Partial<ContactDeps> = {}): ContactDeps => ({
  limiter: memoryLimiter(),
  deliverer: sender(),
  mode: "live",
  log,
  ...o,
});
const ctx = { ip: "1.2.3.4", n: 3 };

describe("processContact", () => {
  it("invalid → field errors + typed values, nothing sent", async () => {
    const d = deps();
    const r = await processContact(fd({ ...good, email: "nope" }), ctx, d);
    expect(r).toMatchObject({ status: "invalid", n: 3, values: { email: "nope", name: "Ada" } });
    expect(r.status === "invalid" && Object.keys(r.errors)).toEqual(["email"]);
    expect(d.deliverer!.send).not.toHaveBeenCalled();
  });
  it("honeypot → a quiet sent, nothing delivered, nothing stored", async () => {
    const store: ContactStore = { record: vi.fn(async () => ({ id: "r" })), markDelivered: vi.fn(async () => {}) };
    const limiter = { hit: vi.fn(async () => ({ ok: true })) };
    const d = deps({ store, limiter });
    expect(await processContact(fd({ ...good, [HONEYPOT]: "http://x" }), ctx, d)).toEqual({ status: "sent", n: 3 });
    expect(d.deliverer!.send).not.toHaveBeenCalled();
    expect(store.record).not.toHaveBeenCalled();
    expect(limiter.hit).not.toHaveBeenCalled();
  });
  it("too fast alone never drops a message: delivered flagged maybeSpam, stored as spam", async () => {
    const store: ContactStore = { record: vi.fn(async () => ({ id: "r" })), markDelivered: vi.fn(async () => {}) };
    const d = deps({ store });
    expect(await processContact(fd({ ...good, elapsed: "800" }), ctx, d)).toEqual({ status: "sent", n: 3 });
    expect(d.deliverer!.send).toHaveBeenCalledWith(expect.objectContaining({ name: "Ada", maybeSpam: true }));
    expect(store.record).toHaveBeenCalledWith(expect.objectContaining({ maybeSpam: true }), "spam");
    // and without a store (step 8) it is still delivered
    const d2 = deps();
    expect(await processContact(fd({ ...good, elapsed: "0" }), ctx, d2)).toEqual({ status: "sent", n: 3 });
    expect(d2.deliverer!.send).toHaveBeenCalledTimes(1);
  });
  it("a normal message is not flagged and is stored as received", async () => {
    const store: ContactStore = { record: vi.fn(async () => ({ id: "r" })), markDelivered: vi.fn(async () => {}) };
    const d = deps({ store });
    await processContact(fd(), ctx, d);
    expect(vi.mocked(d.deliverer!.send).mock.calls[0][0]).not.toHaveProperty("maybeSpam");
    expect(store.record).toHaveBeenCalledWith(expect.anything(), "received");
  });
  it("rate limited → error/limited with the values", async () => {
    const d = deps({ limiter: memoryLimiter({ perKey: 1 }) });
    await processContact(fd(), ctx, d);
    expect(await processContact(fd(), ctx, d)).toMatchObject({ status: "error", reason: "limited", values: { name: "Ada" } });
  });
  it("live → sent (no dev flag); pretend → sent + dev", async () => {
    expect(await processContact(fd(), ctx, deps())).toEqual({ status: "sent", n: 3 });
    expect(await processContact(fd(), ctx, deps({ mode: "pretend" }))).toEqual({ status: "sent", dev: true, n: 3 });
  });
  it("unconfigured → error/unconfigured", async () => {
    expect(await processContact(fd(), ctx, deps({ mode: "unconfigured", deliverer: null }))).toMatchObject({
      status: "error",
      reason: "unconfigured",
    });
  });
  it("delivery fails → error/failed", async () => {
    expect(await processContact(fd(), ctx, deps({ deliverer: sender(false) }))).toMatchObject({ status: "error", reason: "failed" });
  });
  it("step 7 seam: the store records before delivery; a saved message whose email failed is still an error", async () => {
    const order: string[] = [];
    const store: ContactStore = {
      record: vi.fn(async () => (order.push("record"), { id: "row1" })),
      markDelivered: vi.fn(async () => void order.push("mark")),
    };
    const d = sender(false);
    d.send.mockImplementation(async () => (order.push("send"), { ok: false, kind: "upstream" }));
    expect(await processContact(fd(), ctx, deps({ store, deliverer: d }))).toMatchObject({
      status: "error",
      reason: "failed",
      values: { name: "Ada" },
    });
    expect(order).toEqual(["record", "send", "mark"]);
    expect(store.markDelivered).toHaveBeenCalledWith("row1", { ok: false, kind: "upstream" });
  });
  it("saved + email sent → sent, marked with the email id", async () => {
    const store: ContactStore = { record: vi.fn(async () => ({ id: "row1" })), markDelivered: vi.fn(async () => {}) };
    expect(await processContact(fd(), ctx, deps({ store }))).toEqual({ status: "sent", n: 3 });
    expect(store.markDelivered).toHaveBeenCalledWith("row1", { ok: true, emailId: "em_1" });
  });
  it("unconfigured + store: saved (a fast fill as received, not spam), marked failed, still error/unconfigured", async () => {
    const store: ContactStore = { record: vi.fn(async () => ({ id: "row2" })), markDelivered: vi.fn(async () => {}) };
    const r = await processContact(fd({ ...good, elapsed: "500" }), ctx, deps({ store, mode: "unconfigured", deliverer: null }));
    expect(r).toMatchObject({ status: "error", reason: "unconfigured" });
    expect(store.record).toHaveBeenCalledWith(expect.objectContaining({ maybeSpam: true }), "received");
    expect(store.markDelivered).toHaveBeenCalledWith("row2", { ok: false, kind: "unconfigured" });
  });
  it("the limiter saw the DB time out (dbDown) → no record / markDelivered, the email still goes", async () => {
    const store: ContactStore = { record: vi.fn(async () => ({ id: "r" })), markDelivered: vi.fn(async () => {}) };
    const limiter = { hit: vi.fn(async () => ({ ok: true, dbDown: true as const })) };
    const d = deps({ store, limiter });
    expect(await processContact(fd(), ctx, d)).toEqual({ status: "sent", n: 3 });
    expect(store.record).not.toHaveBeenCalled();
    expect(store.markDelivered).not.toHaveBeenCalled();
    expect(d.deliverer!.send).toHaveBeenCalledTimes(1);
  });
  it("a failed markDelivered is logged (message only) and does not change the result", async () => {
    log.error.mockClear();
    const store: ContactStore = {
      record: vi.fn(async () => ({ id: "r" })),
      markDelivered: vi.fn(async () => Promise.reject(new Error("contact_message update failed (timeout)"))),
    };
    expect(await processContact(fd(), ctx, deps({ store }))).toEqual({ status: "sent", n: 3 });
    expect(log.error).toHaveBeenCalledWith(
      "[contact] could not mark the message delivered:",
      "contact_message update failed (timeout)",
    );
  });
  it("n is passed through, so every submit is a new state", async () => {
    const a = await processContact(fd(), { ip: "x", n: 1 }, deps());
    const b = await processContact(fd(), { ip: "x", n: 2 }, deps());
    expect([a.n, b.n]).toEqual([1, 2]);
  });
});
