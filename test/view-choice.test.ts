import { afterEach, describe, expect, it, vi } from "vitest";
import {
  forgetStudy,
  hasStudyCookie,
  prefersStudy,
  projectsHref,
  rememberStudy,
  roomHash,
  subscribeView,
  viewCookie,
  whenActivated,
} from "@/lib/view-choice";

afterEach(() => vi.unstubAllGlobals());

describe("the ms_view cookie", () => {
  it("lasts 180 days on the whole site, Lax, Secure only on https", () => {
    expect(viewCookie(true, true)).toBe("ms_view=study; Max-Age=15552000; Path=/; SameSite=Lax; Secure");
    expect(viewCookie(true, false)).toBe("ms_view=study; Max-Age=15552000; Path=/; SameSite=Lax");
  });

  it("is cleared with the same path", () => {
    expect(viewCookie(false, false)).toBe("ms_view=; Max-Age=0; Path=/; SameSite=Lax");
  });

  it("is read by exact name and value", () => {
    expect(hasStudyCookie("ms_view=study")).toBe(true);
    expect(hasStudyCookie("a=1; ms_view=study; b=2")).toBe(true);
    expect(hasStudyCookie("")).toBe(false);
    expect(hasStudyCookie("ms_view=")).toBe(false);
    expect(hasStudyCookie("xms_view=study")).toBe(false);
    expect(hasStudyCookie("ms_view=study2")).toBe(false);
  });

  it("remember / forget write it and tell subscribers", () => {
    const doc = { cookie: "" };
    vi.stubGlobal("document", doc);
    vi.stubGlobal("location", { protocol: "http:" });
    const seen = vi.fn();
    const stop = subscribeView(seen);
    rememberStudy();
    expect(doc.cookie).toBe(viewCookie(true, false));
    expect(prefersStudy()).toBe(true);
    forgetStudy();
    expect(doc.cookie).toBe(viewCookie(false, false));
    expect(prefersStudy()).toBe(false);
    expect(seen).toHaveBeenCalledTimes(2);
    stop();
    vi.stubGlobal("location", { protocol: "https:" });
    rememberStudy();
    expect(doc.cookie).toBe(viewCookie(true, true));
    expect(seen).toHaveBeenCalledTimes(2);
  });

  it("never throws when cookies are blocked", () => {
    const blocked = {
      get cookie(): string {
        throw new Error("SecurityError");
      },
      set cookie(_: string) {
        throw new Error("SecurityError");
      },
    };
    vi.stubGlobal("document", blocked);
    vi.stubGlobal("location", { protocol: "https:" });
    expect(() => rememberStudy()).not.toThrow();
    expect(prefersStudy()).toBe(false);
  });
});

describe("whenActivated", () => {
  const page = (prerendering: boolean) => Object.assign(new EventTarget(), { prerendering });

  it("runs at once on a normal page", () => {
    const fn = vi.fn();
    whenActivated(fn, page(false));
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("waits on a prerendered page, then runs once", () => {
    const fn = vi.fn();
    const doc = page(true);
    whenActivated(fn, doc);
    expect(fn).not.toHaveBeenCalled();
    doc.dispatchEvent(new Event("prerenderingchange"));
    doc.dispatchEvent(new Event("prerenderingchange"));
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("never runs after the cleanup", () => {
    const fn = vi.fn();
    const doc = page(true);
    whenActivated(fn, doc)();
    doc.dispatchEvent(new Event("prerenderingchange"));
    expect(fn).not.toHaveBeenCalled();
  });
});

describe("links that depend on the view", () => {
  it("projects: the Study's with the cookie, the simple page's without", () => {
    expect(projectsHref(true)).toBe("/study#work");
    expect(projectsHref(false)).toBe("/#q-work");
  });

  it("roomHash maps simple-page hashes to room sections and leaves the rest", () => {
    expect(roomHash("#q-work")).toBe("#work");
    expect(roomHash("#q-how-i-work")).toBe("#how-i-work");
    expect(roomHash("#q-contact")).toBe("#contact");
    expect(roomHash("#q-project-visual-ci")).toBe("#work");
    expect(roomHash("#q-reading")).toBe("#about");
    expect(roomHash("#q-nope")).toBeNull();
    expect(roomHash("#contact")).toBeNull();
    expect(roomHash("")).toBeNull();
  });
});
