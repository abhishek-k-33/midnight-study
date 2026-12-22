import { describe, expect, it } from "vitest";
import { pageEnd } from "./page-ends";

/** a key event on an element inside (or being) `tag`, as closest() would see it */
const press = (key: string, over: Record<string, unknown> = {}, tag = "") =>
  ({
    key,
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    defaultPrevented: false,
    target: { closest: (sel: string) => (tag && sel.split(", ").includes(tag) ? {} : null) },
    ...over,
  }) as unknown as KeyboardEvent;

describe("pageEnd: is this Home / End the page's?", () => {
  it("is, on the page itself", () => {
    expect(pageEnd(press("Home"), false)).toBe("top");
    expect(pageEnd(press("End"), false)).toBe("bottom");
    expect(pageEnd(press("End", { target: null }), false)).toBe("bottom");
  });
  it("no other key is", () => {
    for (const k of ["PageUp", "PageDown", " ", "ArrowUp", "ArrowDown", "h"])
      expect(pageEnd(press(k), false)).toBeNull();
  });
  it("not with a modifier (Shift+End selects, Ctrl+Home is the browser's)", () => {
    for (const m of ["altKey", "ctrlKey", "metaKey", "shiftKey"])
      expect(pageEnd(press("Home", { [m]: true }), false)).toBeNull();
  });
  it("not in a field, nor in a widget that uses the key", () => {
    for (const t of [
      "input",
      "textarea",
      "select",
      "[contenteditable]",
      "[role=grid]",
      "[role=toolbar]",
      "[role=tablist]",
      "[role=menu]",
    ])
      expect(pageEnd(press("End", {}, t), false)).toBeNull();
    expect(pageEnd(press("End", { defaultPrevented: true }), false)).toBeNull();
  });
  it("not with a book or the menu open, wherever the focus is", () => {
    expect(pageEnd(press("Home"), true)).toBeNull();
    expect(pageEnd(press("Home", {}, "dialog"), false)).toBeNull();
  });
});
