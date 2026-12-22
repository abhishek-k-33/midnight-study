"use client";

import { useEffect } from "react";

/**
 * Old shared links to the home page (`/#work`, `/#about`, …) date from when "/"
 * was the room. The plain page's sections use `q-` ids (the room keeps the bare
 * ones, and both pages can be mounted at once), so this maps exactly those five
 * names to their `q-` section: the URL is rewritten in place (no new history
 * entry; Next keeps its own history state), then the section is scrolled to and
 * focused. Runs on load and on `hashchange`.
 *
 * Only while "/" is the page on screen: React Activity destroys effects while a
 * page is hidden, and the pathname check covers the moment /study takes over.
 */
const OLD = new Set(["work", "how-i-work", "about", "skills", "contact"]);

/** The `q-` id for an old room hash, or null (exported for the tests). */
export function oldHashTarget(hash: string): string | null {
  const name = hash.replace(/^#/, "");
  return OLD.has(name) ? `q-${name}` : null;
}

export function OldHashLinks() {
  useEffect(() => {
    let frame = 0;
    const run = () => {
      if (location.pathname !== "/") return;
      const id = oldHashTarget(location.hash);
      if (!id) return;
      const el = document.getElementById(id);
      if (!el || !el.getClientRects().length) return;
      history.replaceState(history.state, "", `${location.pathname}${location.search}#${id}`);
      cancelAnimationFrame(frame);
      // one frame later: after the router's own (failed) hash scroll and first layout
      frame = requestAnimationFrame(() => {
        el.scrollIntoView({ block: "start" });
        el.focus({ preventScroll: true });
      });
    };
    run();
    window.addEventListener("hashchange", run);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", run);
    };
  }, []);
  return null;
}
