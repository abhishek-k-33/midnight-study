import { describe, expect, it } from "vitest";
import { authConfig, isSecretKey } from "./config";
import { fakeJwt } from "./test-helpers";

const URL_ = "https://abcd1234.supabase.co/";

describe("authConfig", () => {
  it("url origin + anon key; https only (http for localhost)", () => {
    expect(authConfig({ SUPABASE_URL: URL_, SUPABASE_ANON_KEY: "sb_publishable_x" })).toEqual({
      url: "https://abcd1234.supabase.co",
      anonKey: "sb_publishable_x",
    });
    expect(authConfig({ SUPABASE_URL: "http://abcd.supabase.co", SUPABASE_ANON_KEY: "k" })).toBeNull();
    expect(authConfig({ SUPABASE_URL: "http://127.0.0.1:54321", SUPABASE_ANON_KEY: "k" })).not.toBeNull();
    expect(authConfig({ SUPABASE_URL: URL_ })).toBeNull();
  });

  it("refuses a secret key posing as the anon key", () => {
    expect(authConfig({ SUPABASE_URL: URL_, SUPABASE_ANON_KEY: "sb_secret_oops" })).toBeNull();
    expect(
      authConfig({ SUPABASE_URL: URL_, SUPABASE_ANON_KEY: "same", SUPABASE_SERVICE_ROLE_KEY: "same" }),
    ).toBeNull();
    const legacyService = fakeJwt(2_000_000_000, { role: "service_role" });
    expect(authConfig({ SUPABASE_URL: URL_, SUPABASE_ANON_KEY: legacyService })).toBeNull();
    const legacyAnon = fakeJwt(2_000_000_000, { role: "anon" });
    expect(authConfig({ SUPABASE_URL: URL_, SUPABASE_ANON_KEY: legacyAnon })).not.toBeNull();
    expect(isSecretKey("sb_publishable_x", { SUPABASE_SERVICE_ROLE_KEY: "sb_secret_y" })).toBe(false);
  });
});
