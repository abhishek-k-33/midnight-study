/**
 * Petting Mero (design/m9/SPEC.md §4), as plain logic: components/cat/PetButton.tsx
 * wires it to the DOM. A pet sets `data-petted` (her pose) and `data-purr` (the
 * "prrr" note) on the cat for PET_MS, says a line in the live region, and
 * ignores pets until it is over (no stacking, no counters, nothing remembered).
 */

/** How long a pet lasts (the reaction and the cool-down), ms. */
export const PET_MS = 1400;

/** What a pet writes to: the `.scene-cat` element. */
export interface PetTarget {
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
}

/** Timers (window.setTimeout / clearTimeout in the page, fakes in tests). */
export interface PetClock {
  set(fn: () => void, ms: number): number;
  clear(id: number): void;
}

/** The live region's line: consecutive pets alternate, so each one is read out. */
export function purrLines() {
  let n = 0;
  return () => (n++ % 2 ? "Mero purrs again." : "Mero purrs.");
}

/**
 * One cat's petting. `settle`: her pose goes back that much earlier, for places
 * whose pose return is delayed in CSS (Projects: the 400ms curious
 * hysteresis), so she is idle again at PET_MS.
 */
export function createPetter(opts: { settle: number; clock: PetClock; say: (line: string) => void; line: () => string }) {
  const { settle, clock, say, line } = opts;
  let busy = false;
  let timers: number[] = [];
  let cat: PetTarget | null = null;
  return {
    get busy() {
      return busy;
    },
    /** Pet her; false (and nothing happens) during the cool-down. */
    pet(target: PetTarget | null): boolean {
      if (busy || !target) return false;
      busy = true;
      cat = target;
      target.setAttribute("data-petted", "");
      target.setAttribute("data-purr", "");
      say(line());
      timers = [
        clock.set(() => target.removeAttribute("data-petted"), PET_MS - settle),
        clock.set(() => {
          target.removeAttribute("data-purr");
          busy = false;
          timers = [];
        }, PET_MS),
      ];
      return true;
    },
    /** Unmount: stop the running pet's timers and put her back at once. */
    dispose() {
      timers.forEach((t) => clock.clear(t));
      timers = [];
      cat?.removeAttribute("data-petted");
      cat?.removeAttribute("data-purr");
      cat = null;
      busy = false;
    },
  };
}
