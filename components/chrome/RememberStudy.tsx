"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { rememberStudy, roomHash, whenActivated } from "@/lib/view-choice";
import { afterHash } from "./HashLink";

/**
 * On every visit to /study: remember it as the visitor's view. The effect runs when
 * the page is shown, never while it is kept mounted but hidden (Activity), so it
 * cannot undo a "Simple view" click. A page the browser only prerendered waits
 * until the visitor really opens it.
 */
export function RememberStudy() {
  const router = useRouter();
  useEffect(
    () =>
      whenActivated(() => {
        rememberStudy();
        landOnSection((url) => router.replace(url, { scroll: false }));
      }),
    [router],
  );
  return null;
}

/**
 * A simple-page hash that came along with the redirect from "/" (#q-contact) becomes
 * the room's (#contact), and the section is shown and focused, as HashLink does. A
 * visitor who has already scrolled or moved focus stays there (only the URL changes);
 * one who starts scrolling before the new URL lands is not pulled back (afterHash).
 */
export function landOnSection(replace: (url: string) => void) {
  const hash = roomHash(location.hash);
  if (!hash) return;
  const el = document.getElementById(hash.slice(1));
  const settled = window.scrollY > 4 || (document.activeElement ?? document.body) !== document.body;
  if (el && !settled) {
    afterHash(el.id, () => {
      el.scrollIntoView({ block: "start", behavior: "instant" });
      el.focus({ preventScroll: true });
    });
  }
  replace(`${location.pathname}${location.search}${hash}`);
}
