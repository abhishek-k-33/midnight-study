import { describe, expect, it } from "vitest";
import { ogSummary } from "@/lib/og/images";

describe("ogSummary (share image line under the title)", () => {
  it("keeps a short first sentence whole", () => {
    expect(ogSummary("A tool that checks screenshots. It has more.")).toBe("A tool that checks screenshots.");
  });
  it("cuts a long first sentence at a word and adds an ellipsis", () => {
    const out = ogSummary(`${"word ".repeat(40)}end.`, 30);
    expect(out.length).toBeLessThanOrEqual(30);
    expect(out.endsWith("word…")).toBe(true);
  });
  it("cuts long text with no spaces without losing it all", () => {
    const out = ogSummary("x".repeat(200), 20);
    expect(out).toBe(`${"x".repeat(19)}…`);
  });
});
