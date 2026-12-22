import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { glideEnd } from "./glide";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("glideEnd", () => {
  it("ends with the glide, and leaves no timer behind", async () => {
    let finish = () => {};
    const end = glideEnd((done) => (finish = done), 500, new AbortController().signal);
    finish();
    await end;
    expect(vi.getTimerCount()).toBe(0);
  });

  it("ends by itself when the glide was replaced and never reports", async () => {
    const ended = vi.fn();
    void glideEnd(() => {}, 500, new AbortController().signal).then(ended);
    await vi.advanceTimersByTimeAsync(499);
    expect(ended).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(ended).toHaveBeenCalledTimes(1);
  });

  it("ends at once on an abort", async () => {
    const stop = new AbortController();
    const end = glideEnd(() => {}, 500, stop.signal);
    stop.abort();
    await end;
    expect(vi.getTimerCount()).toBe(0);
  });
});
