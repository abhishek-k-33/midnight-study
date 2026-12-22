import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { landOnSection } from "@/components/chrome/RememberStudy";

/** "/#q-contact" opened by a returning visitor arrives as /study#q-contact. */
let frames: Array<() => void> = [];
let listeners: Record<string, () => void> = {};
const body = {};
const el = { id: "contact", scrollIntoView: vi.fn(), focus: vi.fn() };
const loc = { hash: "", href: "", pathname: "/study", search: "" };
const win = {
  scrollY: 0,
  addEventListener: (type: string, fn: () => void) => (listeners[type] = fn),
  removeEventListener: (type: string) => delete listeners[type],
};
const doc = {
  body,
  activeElement: body as object,
  getElementById: (id: string) => (id === "contact" ? el : null),
};
const replace = vi.fn();
const go = (hash: string) => {
  loc.hash = hash;
  loc.href = `http://x/study${hash}`;
};
const frame = () => frames.splice(0).forEach((f) => f());

beforeEach(() => {
  frames = [];
  listeners = {};
  win.scrollY = 0;
  doc.activeElement = body;
  vi.clearAllMocks();
  go("#q-contact");
  vi.stubGlobal("location", loc);
  vi.stubGlobal("window", win);
  vi.stubGlobal("document", doc);
  vi.stubGlobal("performance", { now: () => 0 });
  vi.stubGlobal("requestAnimationFrame", (f: () => void) => frames.push(f));
  vi.stubGlobal("cancelAnimationFrame", () => (frames = []));
});
afterEach(() => vi.unstubAllGlobals());

describe("landOnSection", () => {
  it("rewrites the hash, then shows and focuses the section once the URL has landed", () => {
    landOnSection(replace);
    expect(replace).toHaveBeenCalledExactlyOnceWith("/study#contact");
    frame();
    expect(el.focus).not.toHaveBeenCalled();
    go("#contact");
    frame();
    expect(el.scrollIntoView).toHaveBeenCalledTimes(1);
    expect(el.focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
  });

  it("a visitor who has already scrolled, or moved focus, only gets the new URL", () => {
    win.scrollY = 600;
    landOnSection(replace);
    win.scrollY = 0;
    doc.activeElement = {};
    landOnSection(replace);
    expect(replace).toHaveBeenCalledTimes(2);
    go("#contact");
    frame();
    expect(el.scrollIntoView).not.toHaveBeenCalled();
    expect(el.focus).not.toHaveBeenCalled();
  });

  it("scrolling before the URL lands: focus still moves, the page does not", () => {
    landOnSection(replace);
    listeners.wheel();
    go("#contact");
    frame();
    expect(el.scrollIntoView).not.toHaveBeenCalled();
    expect(el.focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
  });

  it("does nothing for the room's own hashes or none", () => {
    for (const h of ["", "#contact", "#q-nope"]) {
      go(h);
      landOnSection(replace);
    }
    expect(replace).not.toHaveBeenCalled();
  });
});
