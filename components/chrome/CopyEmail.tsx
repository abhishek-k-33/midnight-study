"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

type State = "idle" | "copied" | "failed";

const LABEL: Record<State, string> = {
  idle: "Copy",
  copied: "Copied ✓",
  failed: "Select & copy",
};

/**
 * Email + amber Copy button (DESIGN.md §5.1).
 * Copy → "Copied ✓" in Kalam for 2s; the button width springs to the new label.
 * Clipboard fails → "Select & copy" and the address is selected for the visitor.
 * A visually hidden live region announces "Email copied".
 */
export function CopyEmail({
  email,
  className = "",
  addressClassName = "",
  copyLabel = "Copy",
}: {
  email: string;
  className?: string;
  addressClassName?: string;
  /** Accessible name suffix when the address text is hidden (e.g. "Copy email"). */
  copyLabel?: string;
}) {
  const [state, setState] = useState<State>("idle");
  const btn = useRef<HTMLButtonElement>(null);
  const addr = useRef<HTMLSpanElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const timer = useRef<number | undefined>(undefined);

  // After the first change, spring the button width from the old label to the new
  // one. The first render keeps `auto` (the button may sit in a closed dialog).
  // "Copied ✓" is set in Kalam, which may still be loading: re-measure once fonts
  // are ready. Back on "Copy" the inline width is dropped after the spring, so the
  // idle button sizes itself again (e.g. after a late font swap).
  const changed = useRef(false);
  useLayoutEffect(() => {
    const b = btn.current;
    const l = label.current;
    if (!b || !l) return;
    if (!changed.current) {
      changed.current = true;
      return;
    }
    if (l.offsetWidth === 0) {
      b.style.width = "";
      return;
    }
    const fit = () => `${l.offsetWidth + 32 + 4}px`;
    // From the current width to the new one.
    b.style.width = `${b.offsetWidth}px`;
    void b.offsetWidth;
    b.style.width = fit();

    let live = true;
    let release: number | undefined;
    if (state === "idle") {
      // --dur-spring is 500ms (150ms under reduced motion); clear just after it.
      release = window.setTimeout(() => {
        if (live) b.style.width = "";
      }, 600);
    } else {
      void document.fonts?.ready.then(() => {
        if (live) b.style.width = fit();
      });
    }
    return () => {
      live = false;
      window.clearTimeout(release);
    };
  }, [state]);

  // No state updates after unmount.
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    window.clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(email);
      setState("copied");
    } catch {
      setState("failed");
      const sel = window.getSelection();
      if (addr.current && sel) {
        const range = document.createRange();
        range.selectNodeContents(addr.current);
        sel.removeAllRanges();
        sel.addRange(range);
      }
    }
    timer.current = window.setTimeout(() => setState("idle"), 2000);
  }

  return (
    <span className={`copy-email ${className}`}>
      <span ref={addr} className={`copy-email__addr ${addressClassName}`}>
        {email}
      </span>
      <button
        type="button"
        onClick={copy}
        ref={btn}
        className="copy-email__btn"
        data-state={state}
        aria-label={state === "idle" ? `${copyLabel}: ${email}` : undefined}
      >
        <span ref={label} className="copy-email__label">
          {state === "idle" ? copyLabel : LABEL[state]}
        </span>
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {state === "copied" ? "Email copied" : state === "failed" ? "Could not copy. The address is selected." : ""}
      </span>
    </span>
  );
}
