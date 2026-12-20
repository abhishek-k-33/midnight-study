import { describe, expect, it } from "vitest";
import { clientIp } from "./ip";

const h = (o: Record<string, string>) => new Headers(o);

describe("clientIp (rate-limit key)", () => {
  it("prefers the headers Vercel sets itself", () => {
    expect(
      clientIp(h({ "x-vercel-forwarded-for": "9.9.9.9", "x-real-ip": "8.8.8.8", "x-forwarded-for": "1.1.1.1, 2.2.2.2" })),
    ).toBe("9.9.9.9");
    expect(clientIp(h({ "x-real-ip": " 8.8.8.8 ", "x-forwarded-for": "1.1.1.1" }))).toBe("8.8.8.8");
  });
  it("falls back to the first x-forwarded-for hop, then unknown", () => {
    expect(clientIp(h({ "x-forwarded-for": " 1.1.1.1 , 2.2.2.2" }))).toBe("1.1.1.1");
    expect(clientIp(h({ "x-forwarded-for": "2001:db8::1" }))).toBe("2001:db8::1");
    expect(clientIp(h({}))).toBe("unknown");
    expect(clientIp(h({ "x-vercel-forwarded-for": " ", "x-forwarded-for": "" }))).toBe("unknown");
  });
  it("empty preferred headers do not hide a later one", () => {
    expect(clientIp(h({ "x-vercel-forwarded-for": "", "x-real-ip": ",", "x-forwarded-for": "3.3.3.3" }))).toBe("3.3.3.3");
  });
});
