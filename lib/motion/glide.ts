/**
 * Waits for a glide that reports its own end, but never for ever: Lenis does not
 * call `onComplete` when a glide is replaced or reset (a wheel, a header jump).
 * Resolves on whichever comes first: the end, `ms`, or the abort.
 */
export function glideEnd(start: (done: () => void) => void, ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const end = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", end);
      resolve();
    };
    const timer = setTimeout(end, ms);
    signal.addEventListener("abort", end);
    start(end);
  });
}
