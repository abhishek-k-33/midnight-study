"use client";

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useMotion } from "@/components/motion/MotionProvider";
import { STEP_COUNT, stepKey, stepScrollY } from "@/lib/room/steps";
import { settle } from "@/lib/room/world";

export interface StepTab {
  id: string;
  word: string;
  phase: string;
}

/**
 * The How I work stepper (DESIGN.md §5.14) as an ARIA tablist with manual
 * activation: arrow keys / Home / End move focus, Enter or Space (or a click)
 * picks the step. Inactive panels stay in the layout (visibility: hidden, so
 * the text box never changes height between steps) and, from the first frame of
 * their fade (inert), out of the a11y tree and the Tab order.
 * Renders the head, the pill row and the tab panels; the parent hold places
 * them (how.css), so the pills can run along the bottom in camera mode.
 *
 * The step itself lives on the hold as `data-step` (the CSS for the monitor
 * keys off it):
 *  camera   RoomMotion writes it from the scroll; a tab click scrolls to that
 *           step's spot in the pinned hold and the camera does the rest.
 *  reduced  a tab click writes it directly: the frame swaps at once.
 *  stack    not shown (the steps are stacked frames, see HowIWorkScene).
 * This component only reads it back (MutationObserver), so there is one writer per mode.
 */
export function StepTabs({ head, tabs, panels }: { head: ReactNode; tabs: StepTab[]; panels: ReactNode[] }) {
  const { mode, lenis } = useMotion();
  const [step, setStep] = useState(0);
  /** the tab with keyboard focus (roving tabindex), null when focus is outside the list */
  const [focused, setFocused] = useState<number | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const hold = list.current?.closest<HTMLElement>(".hiw");
    if (!hold) return;
    const read = () => {
      const k = Number(hold.dataset.step);
      if (Number.isInteger(k) && k >= 0 && k < STEP_COUNT) setStep(k);
    };
    read();
    const mo = new MutationObserver(read);
    mo.observe(hold, { attributes: true, attributeFilter: ["data-step"] });
    return () => mo.disconnect();
  }, []);

  // The step can change under a focused panel (camera: a wheel scroll). Focus
  // follows to the panel now shown, instead of staying on a hidden one.
  const panelsRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = panelsRef.current;
    const a = document.activeElement;
    if (!box || !a || !box.contains(a)) return;
    const current = box.children[step] as HTMLElement | undefined;
    if (current && !current.contains(a)) current.focus({ preventScroll: true });
  }, [step]);

  const select = (k: number) => {
    const hold = list.current?.closest<HTMLElement>(".hiw");
    const track = hold?.parentElement;
    if (!hold || !track) return;
    if (mode === "camera") {
      const top = track.getBoundingClientRect().top + window.scrollY;
      const y = stepScrollY(k, top, track.offsetHeight - window.innerHeight);
      if (lenis) lenis.scrollTo(y, { duration: 0.9, easing: settle });
      else window.scrollTo({ top: y, behavior: "instant" });
    } else {
      hold.dataset.step = String(k);
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    // Alt+Arrow (history), Ctrl+Home/End (page) and the like are not ours
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const k = stepKey(e.key, focused ?? step, tabs.length);
    if (k === null) return;
    e.preventDefault();
    buttons.current[k]?.focus();
  };

  const rove = focused ?? step;

  const tabpanels = (
    <div ref={panelsRef} className="hiw__panels">
      {panels.map((panel, k) => (
        <div
          key={tabs[k].id}
          role="tabpanel"
          id={`hiw-panel-${tabs[k].id}`}
          aria-labelledby={`hiw-tab-${tabs[k].id}`}
          tabIndex={k === step ? 0 : -1}
          data-off={k !== step || undefined}
          aria-hidden={k !== step || undefined}
          inert={k !== step}
          className="hiw__tabpanel"
        >
          {panel}
        </div>
      ))}
    </div>
  );

  // DOM order = reading and Tab order (APG): the head, the tabs, then the active panel.
  return (
    <>
      <div className="hiw__head">{head}</div>
      <div
        ref={list}
        role="tablist"
        aria-label="How I work, step by step"
        className="hiw__tabs"
        onKeyDown={onKeyDown}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(null);
        }}
      >
        {tabs.map((t, k) => (
          <button
            key={t.id}
            ref={(el) => {
              buttons.current[k] = el;
            }}
            type="button"
            role="tab"
            id={`hiw-tab-${t.id}`}
            aria-selected={k === step}
            aria-controls={`hiw-panel-${t.id}`}
            tabIndex={k === rove ? 0 : -1}
            data-k={k}
            data-state={k < step ? "done" : k === step ? "active" : "next"}
            className="hiw-tab"
            onFocus={(e) => {
              setFocused(k);
              // reduced: the row scrolls sideways on narrow screens, and the browser
              // only scrolls a fully hidden tab into view: bring a cut one in too
              // (camera: the row always fits, and the page scroll is the camera's)
              if (mode !== "camera") e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
            }}
            onClick={() => select(k)}
          >
            <span className="hiw-tab__pill">
              <span className="hiw-tab__n" aria-hidden="true">
                {k < step ? (
                  <svg viewBox="0 0 16 16" focusable="false">
                    <path d="M3 8.5l3.2 3L13 4.5" />
                  </svg>
                ) : (
                  k + 1
                )}
              </span>
              <span className="hiw-tab__word">{t.word}</span>
              <span className="sr-only">, </span>
              <span className="hiw-tab__phase">{t.phase}</span>
            </span>
          </button>
        ))}
      </div>
      {tabpanels}
    </>
  );
}
