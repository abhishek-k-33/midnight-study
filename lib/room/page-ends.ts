/**
 * Home and End in the camera room (DESIGN.md §8.3): from far away they are a
 * trip, like a header link. Only when the page itself would get the key: with a
 * modifier, in a form field, in anything that uses these keys itself (the
 * stepper, the shelf, the decks, the chessboard) or with a book or the menu
 * open, the key keeps its normal work.
 *
 * Pure: unit-tested in page-ends.test.ts, used by RoomMotion.
 */

const OWN_KEYS =
  "input, textarea, select, [contenteditable], dialog, [role=dialog], [role=menu], [role=menubar], [role=listbox], [role=tablist], [role=toolbar], [role=grid]";

type Key = Pick<
  KeyboardEvent,
  "key" | "altKey" | "ctrlKey" | "metaKey" | "shiftKey" | "defaultPrevented" | "target"
>;

/** Which end of the page this key goes to, or null. `modal`: a dialog is open (focus may be on the body). */
export function pageEnd(e: Key, modal: boolean): "top" | "bottom" | null {
  if (e.key !== "Home" && e.key !== "End") return null;
  if (modal || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return null;
  if ((e.target as Element | null)?.closest?.(OWN_KEYS)) return null;
  return e.key === "Home" ? "top" : "bottom";
}
