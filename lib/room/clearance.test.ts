import { describe, expect, it } from "vitest";
import { clearance } from "./clearance";

describe("clearance (scroll margin + the page's scroll padding)", () => {
  it("adds the element's margin and the page's padding", () => {
    expect(clearance("0px", "96px")).toBe(96);
    expect(clearance("96px", "0px")).toBe(96);
    expect(clearance("10px", "96px")).toBe(106);
  });
  it("treats auto / empty as none", () => {
    expect(clearance("0px", "auto")).toBe(0);
    expect(clearance("", "")).toBe(0);
    expect(clearance("96px", "auto")).toBe(96);
  });
});
