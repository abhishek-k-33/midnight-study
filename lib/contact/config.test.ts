import { describe, expect, it } from "vitest";
import { site } from "@/content/site";
import { contactConfig, DEFAULT_FROM } from "./config";

describe("contact config", () => {
  it("a key → live", () => {
    expect(contactConfig({ RESEND_API_KEY: "re_x", VERCEL_ENV: "production" })).toMatchObject({ mode: "live", apiKey: "re_x" });
  });
  it("no key on production → unconfigured", () => {
    expect(contactConfig({ VERCEL_ENV: "production" }).mode).toBe("unconfigured");
    expect(contactConfig({ VERCEL_ENV: "production", RESEND_API_KEY: "  " }).mode).toBe("unconfigured");
  });
  it("no key anywhere else → pretend", () => {
    for (const VERCEL_ENV of ["preview", "development", undefined]) expect(contactConfig({ VERCEL_ENV }).mode).toBe("pretend");
  });
  it("defaults: to = the site email, from = Resend's test sender", () => {
    expect(contactConfig({})).toMatchObject({ to: site.email, from: DEFAULT_FROM });
    expect(contactConfig({ CONTACT_TO_EMAIL: "me@x.com", CONTACT_FROM_EMAIL: "P <a@b.c>" })).toMatchObject({
      to: "me@x.com",
      from: "P <a@b.c>",
    });
  });
});
