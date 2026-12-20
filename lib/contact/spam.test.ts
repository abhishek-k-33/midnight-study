import { describe, expect, it } from "vitest";
import { HONEYPOT, MAYBE_SPAM, spamCheck } from "./spam";

describe("spam check", () => {
  it("honeypot filled → honeypot", () => {
    expect(spamCheck({ honeypot: "http://spam", elapsed: "9000" })).toBe("honeypot");
    expect(spamCheck({ honeypot: "  ", elapsed: "9000" })).toBe("ok");
  });
  it("too fast under 3 s", () => {
    expect(spamCheck({ honeypot: "", elapsed: "0" })).toBe("too-fast");
    expect(spamCheck({ honeypot: "", elapsed: "2999" })).toBe("too-fast");
    expect(spamCheck({ honeypot: "", elapsed: "3000" })).toBe("ok");
  });
  it("missing or garbage time is ok (no JS, no timer)", () => {
    for (const elapsed of [null, undefined, "", "abc", "NaN", "-5"]) expect(spamCheck({ honeypot: null, elapsed })).toBe("ok");
  });
  it("the honeypot name is one autofill does not recognise", () => {
    expect(HONEYPOT).not.toMatch(/web|site|url|name|mail|phone|address|company|org/i);
    expect(MAYBE_SPAM).toBe("[maybe spam] ");
  });
});
