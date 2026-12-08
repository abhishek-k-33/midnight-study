"use client";

import { HashLink } from "./HashLink";

/**
 * "Skip to content" (DESIGN.md §10.2): first focusable, a cream pill top-left on focus.
 * HashLink keeps the #content history entry inside the router and moves focus to the target.
 */
export function SkipLink({ target = "content" }: { target?: string }) {
  return (
    <HashLink target={target} className="skip-link pill">
      Skip to content
    </HashLink>
  );
}
