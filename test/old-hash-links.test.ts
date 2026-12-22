import { describe, expect, it } from "vitest";
import { oldHashTarget } from "@/components/chrome/OldHashLinks";

describe("old room links on the plain home page", () => {
  it("maps exactly the five old section names to their q- ids", () => {
    for (const name of ["work", "how-i-work", "about", "skills", "contact"]) {
      expect(oldHashTarget(`#${name}`)).toBe(`q-${name}`);
    }
  });

  it("leaves every other hash alone", () => {
    for (const h of ["", "#", "#q-work", "#reading", "#statement", "#content", "#Work", "#work-x"]) {
      expect(oldHashTarget(h)).toBeNull();
    }
  });
});
