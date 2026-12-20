import { describe, expect, it } from "vitest";
import {
  atMaxAge,
  isSecure,
  jwtExp,
  names,
  pkceCookieOptions,
  RT_MAX_AGE,
  sessionCookieOptions,
  tokenFits,
} from "./cookies";
import { fakeJwt } from "./test-helpers";

describe("cookies", () => {
  it("names depend on VERCEL", () => {
    expect(isSecure({ VERCEL: "1" })).toBe(true);
    expect(isSecure({})).toBe(false);
    expect(isSecure({ NODE_ENV: "development" })).toBe(false);
    expect(names(true)).toEqual({
      at: "__Secure-ms_admin_at",
      rt: "__Secure-ms_admin_rt",
      pkce: "__Secure-ms_admin_pkce",
    });
    expect(names(false)).toEqual({ at: "ms_admin_at", rt: "ms_admin_rt", pkce: "ms_admin_pkce" });
  });

  it("secure in production builds too; ADMIN_COOKIE_SECURE overrides both ways", () => {
    expect(isSecure({ NODE_ENV: "production" })).toBe(true);
    expect(isSecure({ NODE_ENV: "production", ADMIN_COOKIE_SECURE: "0" })).toBe(false);
    expect(isSecure({ VERCEL: "1", ADMIN_COOKIE_SECURE: "0" })).toBe(false);
    expect(isSecure({ NODE_ENV: "development", ADMIN_COOKIE_SECURE: "1" })).toBe(true);
    expect(isSecure({ NODE_ENV: "production", ADMIN_COOKIE_SECURE: "maybe" })).toBe(true);
    // reader and writer use the same names for the same env
    const env = { NODE_ENV: "production" };
    expect(names(isSecure(env)).at).toBe("__Secure-ms_admin_at");
  });

  it("flags as in ADMIN.md §4", () => {
    expect(sessionCookieOptions(true, RT_MAX_AGE)).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/admin",
      maxAge: 604800,
    });
    expect(sessionCookieOptions(false, 3600).secure).toBe(false);
    expect(pkceCookieOptions(true)).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/admin/auth",
      maxAge: 600,
    });
  });

  it("jwtExp reads exp and returns null on junk", () => {
    expect(jwtExp(fakeJwt(1234567890))).toBe(1234567890);
    expect(jwtExp(undefined)).toBeNull();
    expect(jwtExp("")).toBeNull();
    expect(jwtExp("a.b")).toBeNull();
    expect(jwtExp("a.%%%.c")).toBeNull();
    expect(jwtExp(`x.${Buffer.from('{"exp":"soon"}').toString("base64url")}.y`)).toBeNull();
    expect(jwtExp(`x.${Buffer.from("[1]").toString("base64url")}.y`)).toBeNull();
  });

  it("atMaxAge and the size guard", () => {
    expect(atMaxAge(3600)).toBe(3600);
    expect(atMaxAge(0)).toBe(3600);
    expect(atMaxAge(Number.NaN)).toBe(3600);
    expect(atMaxAge(10 ** 9)).toBe(86400);
    expect(tokenFits("x".repeat(3800))).toBe(true);
    expect(tokenFits("x".repeat(3801))).toBe(false);
  });
});
