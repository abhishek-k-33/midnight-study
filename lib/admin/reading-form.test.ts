import { describe, expect, it } from "vitest";
import { parseReadingForm } from "./reading-form";

const fd = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};
const good = { title: " Dune ", author: " Frank Herbert ", page: "120", pages: "600", note: " Slow start. " };

describe("parseReadingForm", () => {
  it("trims, maps pages → total_pages", () => {
    const r = parseReadingForm(fd(good));
    expect(r).toEqual({
      ok: true,
      data: { title: "Dune", author: "Frank Herbert", page: 120, total_pages: 600, note: "Slow start." },
      values: { title: "Dune", author: "Frank Herbert", page: "120", pages: "600", note: "Slow start." },
    });
  });

  it("a note of 240 emoji (480 UTF-16 units) is rejected; 240 ASCII is fine", () => {
    const r = parseReadingForm(fd({ ...good, note: "\u{1F600}".repeat(240) }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.note).toBe("Note: at most 240 characters");
    expect(parseReadingForm(fd({ ...good, note: "a".repeat(240) })).ok).toBe(true);
  });

  it("page past pages, empty fields, non-numbers", () => {
    const past = parseReadingForm(fd({ ...good, page: "601" }));
    expect(!past.ok && past.errors.page).toBe("Page can't be past the last page");
    const blank = parseReadingForm(fd({ title: "  ", author: "", page: "", pages: "", note: "" }));
    expect(!blank.ok && blank.errors).toEqual({
      title: "Title is required",
      author: "Author is required",
      page: "Page is required",
      pages: "Pages is required",
      note: "Note is required",
    });
    const nan = parseReadingForm(fd({ ...good, page: "1.5", pages: "0" }));
    expect(!nan.ok && nan.errors.page).toMatch(/whole number/);
    expect(!nan.ok && nan.errors.pages).toMatch(/whole number/);
    const big = parseReadingForm(fd({ ...good, pages: "20001" }));
    expect(!big.ok && big.errors.pages).toBe("Pages: at most 20000");
  });

  it("echoes trimmed values on error; page 0 is allowed", () => {
    const r = parseReadingForm(fd({ ...good, title: "x".repeat(81) }));
    expect(!r.ok && r.values.author).toBe("Frank Herbert");
    expect(parseReadingForm(fd({ ...good, page: "0" })).ok).toBe(true);
  });
});
