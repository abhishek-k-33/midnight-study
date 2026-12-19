"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { CAMERA_QUERY } from "@/lib/motion/modes";
import { createPetter, purrLines } from "@/lib/room/pet";

/** The shared polite live region in Room. */
export const CAT_STATUS_ID = "mero-status";

const noop = () => () => {};
/** Consecutive pets alternate the text (across places), so it is read again. */
const nextLine = purrLines();
const clock = {
  set: (fn: () => void, ms: number) => window.setTimeout(fn, ms),
  clear: (id: number) => window.clearTimeout(id),
};
const say = (line: string) => {
  const status = document.getElementById(CAT_STATUS_ID);
  if (status) status.textContent = line;
};

/**
 * The place whose pet button had focus when it was hidden (a camera ↔ stack
 * switch hides one instance and shows the other, e.g. About's): the shown
 * instance takes the focus back.
 */
let focusPlace: string | null = null;

/**
 * The pet button over Mero (SPEC §4): a real button, transparent, on her
 * visible body. Rendered only once JS runs (never a dead button without JS).
 * The petting itself (pose, note, live region, cool-down) is lib/room/pet.ts.
 * `settle`: see createPetter.
 */
export function PetButton({ settle = 0, style }: { settle?: number; style?: CSSProperties }) {
  const ready = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const ref = useRef<HTMLButtonElement>(null);
  const [petter] = useState(() => createPetter({ settle, clock, say, line: nextLine }));

  useEffect(() => () => petter.dispose(), [petter]);

  // a mode switch: if this place's button had focus and that instance is now
  // hidden, focus this one once it can take it (RoomMotion pins it first)
  useEffect(() => {
    if (!ready) return;
    const mq = window.matchMedia(CAMERA_QUERY);
    const timers: number[] = [];
    const refocus = () => {
      const btn = ref.current;
      const place = btn?.closest<HTMLElement>(".scene-cat")?.dataset.place;
      if (!btn || !place || focusPlace !== place) return;
      const a = document.activeElement;
      if (a && a !== document.body) return;
      if (btn.getClientRects().length) btn.focus({ preventScroll: true });
    };
    const onChange = () => {
      timers.push(window.setTimeout(refocus, 50), window.setTimeout(refocus, 400));
    };
    mq.addEventListener("change", onChange);
    return () => {
      mq.removeEventListener("change", onChange);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [ready]);

  if (!ready) return null;

  return (
    <button
      ref={ref}
      type="button"
      className="scene-cat__pet"
      aria-label="Pet Mero"
      onClick={() => petter.pet(ref.current?.closest<HTMLElement>(".scene-cat") ?? null)}
      onFocus={(e) => {
        focusPlace = e.currentTarget.closest<HTMLElement>(".scene-cat")?.dataset.place ?? null;
      }}
      onBlur={(e) => {
        // a blur because the instance was hidden keeps the place for the hand-over
        if (e.currentTarget.getClientRects().length) focusPlace = null;
      }}
      style={style}
    />
  );
}
