import { describe, expect, it } from "vitest";
import { challengeOf, newVerifier, VERIFIER_RE } from "./pkce";

describe("pkce", () => {
  // RFC 7636 Appendix B (verifier = base64url of the 32 octets listed there;
  // design/m7/ADMIN.md §12 quotes it with a typo).
  it("RFC 7636 Appendix B vector", async () => {
    expect(await challengeOf("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk")).toBe(
      "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM",
    );
  });

  it("verifiers are 43–128 chars of the allowed set, and differ", () => {
    const a = newVerifier();
    const b = newVerifier();
    expect(a).toHaveLength(112);
    expect(a.length).toBeGreaterThanOrEqual(43);
    expect(a.length).toBeLessThanOrEqual(128);
    expect(VERIFIER_RE.test(a)).toBe(true);
    expect(a).not.toBe(b);
  });

  it("challenge is base64url without padding", async () => {
    const c = await challengeOf(newVerifier());
    expect(c).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });
});
