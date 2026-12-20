import { describe, expect, it } from "vitest";
import { memoryLimiter } from "./rate-limit";

const clock = () => {
  let t = 1_000_000;
  return { now: () => t, go: (ms: number) => (t += ms) };
};

describe("memory rate limiter", () => {
  it("5 pass, the 6th is blocked with a wait", async () => {
    const c = clock();
    const l = memoryLimiter({ now: c.now });
    for (let i = 0; i < 5; i++) expect((await l.hit("ip")).ok).toBe(true);
    const r = await l.hit("ip");
    expect(r.ok).toBe(false);
    expect(r.retryAfterS).toBe(600);
  });
  it("the window slides", async () => {
    const c = clock();
    const l = memoryLimiter({ now: c.now, perKey: 2, windowMs: 1000 });
    await l.hit("ip");
    c.go(600);
    await l.hit("ip");
    expect((await l.hit("ip")).ok).toBe(false);
    c.go(401); // the first hit has left the window
    expect((await l.hit("ip")).ok).toBe(true);
    expect((await l.hit("ip")).ok).toBe(false);
  });
  it("keys are separate", async () => {
    const l = memoryLimiter({ perKey: 1 });
    expect((await l.hit("a")).ok).toBe(true);
    expect((await l.hit("b")).ok).toBe(true);
    expect((await l.hit("a")).ok).toBe(false);
  });
  it("the global cap holds across keys", async () => {
    const l = memoryLimiter({ perKey: 5, global: 3 });
    for (const k of ["a", "b", "c"]) expect((await l.hit(k)).ok).toBe(true);
    expect((await l.hit("d")).ok).toBe(false);
  });
});
