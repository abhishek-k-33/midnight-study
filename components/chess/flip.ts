/**
 * Board ⇄ chess-book transition (DESIGN.md §8.5, PLAN risk "board flip between
 * pages": fake it). Client-only DOM helpers, no React. Two fixed layers on <body>
 * (they survive the route change), both inert and aria-hidden:
 *
 *  - the board card: a copy of the board, turning edge-on (or back from edge-on);
 *  - the page veil: a cream page laid out exactly like the book's first screen
 *    (same classes, same padding, the title left blank for the typeset). It sits
 *    at the book's rect; a transform makes it start or end at the board's rect.
 *
 *  out  board card 0→90° (450ms), then the veil −90°→0° while growing from the
 *       board's rect to the page's (450ms). Both start together on one clock (the
 *       veil's half delayed, overlapping the card's by SEAM), so no frame has
 *       neither on screen. At 85% the caller navigates. The book
 *       page finds the veil already over its own first screen, so one 160ms fade
 *       hands over (`settleVeil`); the title then types in.
 *  back "Back to the board" fades the veil in over the book (`coverForBack`), then
 *       goes back; the room puts the board back, and the veil shrinks onto it
 *       edge-on, then the board card turns back to face up (`landVeil`, chained
 *       the same way).
 *
 * A veil nobody claims (a failed navigation) fades itself away, so the page is
 * never left covered. Reduced motion never uses a veil (a 200ms fade instead).
 * Also: where to come back to (`saveReturn` / `findReturn` / `clearReturn`, sessionStorage).
 */

export const VEIL_ID = "board-veil";
const CARD_ID = "board-veil-card";
/** Behind the "back" veil: the night desk over the whole viewport, so the room
 * (its header, its scroll restore) never shows around the page before it lands. */
const DESK_ID = "board-veil-desk";
const SETTLE = "cubic-bezier(0.2, 0.8, 0.2, 1)";
const EASE_IN = "cubic-bezier(0.5, 0, 0.9, 0.4)";
const HALF = 450;
/** The two halves overlap by this much: at 60Hz 450ms is a whole number of frames,
 * so without it one frame lands exactly on the seam, with both layers edge-on. */
const SEAM = 20;
/** The handover fade (book ⇄ veil). */
export const HANDOVER_MS = 160;

export interface BookHead {
  /** project number: the running header's page number */
  gameNo: number;
  title: string;
}

type Rect = { left: number; top: number; width: number; height: number };

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** The book's first screen: the same classes as the real page (app/work/[slug]/page.tsx). */
function backFace(head: BookHead) {
  return `<div class="book veil__page">
  <div class="book__runhead"><span><span class="book__runlong">The Midnight Study · </span>Case studies</span><span>p. ${10 + head.gameNo * 12}</span></div>
  <div class="book__titleblock">
    <p class="book__game">Case study</p>
    <p class="book__title veil__title">${esc(head.title)}</p>
  </div>
</div>`;
}

/**
 * Where the book's page will be on screen (scrolled to the top): mirrors
 * app/styles/book.css (.book-top height, .book width / margins, the wide margin
 * at ≥ 87.5rem). settleVeil corrects any small difference on arrival.
 */
export function pageRect(
  vw = window.innerWidth,
  vh = window.innerHeight,
  cw = document.documentElement.clientWidth,
): Rect {
  // media queries use the viewport width; the page is centred in the client width
  const max = 1120 + (vw >= 87.5 * 16 ? 200 : 0);
  const width = Math.min(max, cw - 16);
  const top = bookTop();
  return { left: (cw - width) / 2, top, width, height: vh - top };
}
/** .book-top height: 20px + the pill (--pill-h: 48px, 44px on small screens) + 24px. */
const bookTop = () =>
  44 + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--pill-h")) || 48);

/** The visible part of the real book (clipped to the viewport). */
function visible(book: HTMLElement): Rect {
  const b = book.getBoundingClientRect();
  const top = Math.max(0, b.top);
  return {
    left: b.left,
    top,
    width: b.width,
    height: Math.max(0, Math.min(b.bottom, window.innerHeight) - top),
  };
}

function place(el: HTMLElement, r: Rect) {
  el.style.left = `${r.left}px`;
  el.style.top = `${r.top}px`;
  el.style.width = `${r.width}px`;
  el.style.height = `${r.height}px`;
}

/** A layer on <body>: hidden from assistive tech and never focusable. */
function layer(id: string, className: string, r: Rect) {
  document.getElementById(id)?.remove();
  const el = document.createElement("div");
  el.id = id;
  el.className = className;
  el.setAttribute("aria-hidden", "true");
  el.inert = true;
  place(el, r);
  document.body.append(el);
  return el;
}

/** A copy of the board with nothing focusable or addressable left in it. */
function boardCopy(frame: HTMLElement) {
  const copy = frame.cloneNode(true) as HTMLElement;
  // the real board is hidden (opacity 0) while a copy stands in: never copy that
  copy.style.removeProperty("opacity");
  for (const el of [copy, ...copy.querySelectorAll<HTMLElement>("*")]) {
    el.removeAttribute("id");
    el.removeAttribute("tabindex");
    el.removeAttribute("role");
    el.removeAttribute("aria-label");
    el.removeAttribute("aria-describedby");
  }
  return copy;
}

function makeCard(frame: HTMLElement) {
  const card = layer(CARD_ID, "veil veil--card", frame.getBoundingClientRect());
  // the copy lives outside .cboard: bring the frame width with it
  card.style.setProperty("--frame", getComputedStyle(frame).getPropertyValue("--frame"));
  card.append(boardCopy(frame));
  return card;
}

function makeVeil(r: Rect, head: BookHead, dir: "out" | "back") {
  const veil = layer(VEIL_ID, "veil veil--page", r);
  veil.dataset.dir = dir;
  veil.innerHTML = backFace(head);
  return veil;
}

/**
 * The transform that puts a veil laid out at `page` onto `box`, turned by `deg`.
 * It turns as a page of `box`'s size would, seen like the board card: the depth is
 * scaled with the width (scale3d's z), and the perspective is centred on the veil
 * itself (translate first). A plain scale() would leave the depth of the full-size
 * page: its near edge would swing ~650px towards the eye and blow up past the
 * viewport (taller than the screen while edge-on).
 */
function onto(page: Rect, box: Rect, deg: number) {
  const dx = box.left + box.width / 2 - (page.left + page.width / 2);
  const dy = box.top + box.height / 2 - (page.top + page.height / 2);
  const sx = box.width / page.width;
  return `translate(${dx}px, ${dy}px) perspective(1400px) scale3d(${sx}, ${
    box.height / page.height
  }, ${sx}) rotateY(${deg}deg)`;
}
const FLAT = "translate(0px, 0px) perspective(1400px) scale3d(1, 1, 1) rotateY(0deg)";

/** Put `second` (delayed by about `first`'s duration) on `first`'s clock, so it starts on time. */
function chain(first: Animation, second: Animation) {
  void first.ready.then(
    () => {
      if (first.startTime !== null && second.playState !== "idle") second.startTime = first.startTime;
    },
    () => {},
  );
}

/** Fade a veil out and remove it (also the safety net). */
export function dropVeil(veil: HTMLElement | null = document.getElementById(VEIL_ID), ms = 220) {
  document.getElementById(CARD_ID)?.remove();
  fadeDesk(ms);
  if (!veil || veil.dataset.dropping) return;
  veil.dataset.dropping = "1";
  const a = veil.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: ms,
    easing: "ease-out",
    fill: "forwards",
  });
  const done = () => {
    veil.remove();
    window.dispatchEvent(new Event("veil:gone"));
  };
  a.finished.then(done, done);
}

function safety(veil: HTMLElement, ms: number) {
  window.setTimeout(() => {
    if (veil.isConnected && !veil.dataset.claimed) dropVeil(veil);
  }, ms);
}

/**
 * Turn the board over into the book's page (900ms) and call `go` at 85%.
 * Resolves when the turn is done; the veil then waits for the book page.
 * Aborted (`signal`: the visitor pressed Back mid-flip): `go` never runs, the
 * layers go and the board shows again.
 */
export async function flipOut(
  frame: HTMLElement,
  head: BookHead,
  go: () => void,
  signal?: AbortSignal,
): Promise<void> {
  if (signal?.aborted) return;
  const board = frame.getBoundingClientRect();
  const card = makeCard(frame);
  // the real board is under the copy: hide it while the copy turns (the room's
  // restore effect shows it again; the timer covers a navigation that never lands)
  // (opacity, not visibility: a hidden element would lose keyboard focus)
  frame.style.opacity = "0";
  window.setTimeout(() => (frame.style.opacity = ""), 6000);
  const undo = () => {
    document.getElementById(CARD_ID)?.remove();
    document.getElementById(VEIL_ID)?.remove();
    frame.style.opacity = "";
  };
  signal?.addEventListener("abort", undo, { once: true });
  // the veil is laid in now, edge-on (invisible) until its half starts
  const page = pageRect();
  const veil = makeVeil(page, head, "out");
  const fold = card.animate(
    [{ transform: "perspective(1400px) rotateY(0deg)" }, { transform: "perspective(1400px) rotateY(90deg)" }],
    {
      duration: HALF,
      easing: EASE_IN,
      fill: "forwards",
    },
  );
  const turn = veil.animate([{ transform: onto(page, board, -90) }, { transform: FLAT }], {
    duration: HALF,
    delay: HALF - SEAM,
    easing: SETTLE,
    fill: "both",
  });
  chain(fold, turn);
  await fold.finished.catch(() => {});
  if (signal?.aborted) return;
  card.remove();
  const timer = window.setTimeout(() => {
    if (signal?.aborted) return;
    signal?.removeEventListener("abort", undo);
    go();
  }, 0.7 * HALF);
  signal?.addEventListener("abort", () => window.clearTimeout(timer), { once: true });
  safety(veil, 6000);
  await turn.finished.catch(() => {});
}

/** On the book page: the veil is already over the first screen; hand over with one fade. */
export async function settleVeil(book: HTMLElement): Promise<boolean> {
  const veil = document.getElementById(VEIL_ID);
  if (!veil || veil.dataset.dir !== "out") return false;
  veil.dataset.claimed = "1";
  // let the turn finish (it may still be running when the page mounts)
  await Promise.all(veil.getAnimations().map((a) => a.finished.catch(() => {})));
  const to = visible(book);
  const from = veil.getBoundingClientRect();
  // a small correction only (a scrollbar, a different header height)
  if (Math.abs(from.left - to.left) + Math.abs(from.top - to.top) + Math.abs(from.width - to.width) > 1) {
    place(veil, { ...to, height: from.height });
  }
  dropVeil(veil, HANDOVER_MS);
  return true;
}

/** "Back to the board": fade the book's first screen in over the page, then go back. */
export function coverForBack(book: HTMLElement, head: BookHead) {
  const desk = layer(DESK_ID, "veil veil--desk", {
    left: 0,
    top: 0,
    width: window.innerWidth,
    height: window.innerHeight,
  });
  desk.animate([{ opacity: 0 }, { opacity: 1 }], { duration: HANDOVER_MS, easing: "ease-out" });
  const veil = makeVeil(visible(book), head, "back");
  veil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: HANDOVER_MS, easing: "ease-out" });
  safety(veil, 3000);
}

function fadeDesk(ms: number) {
  const desk = document.getElementById(DESK_ID);
  if (!desk || desk.dataset.dropping) return;
  desk.dataset.dropping = "1";
  const gone = () => desk.remove();
  desk
    .animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: "ease-out", fill: "forwards" })
    .finished.then(gone, gone);
}

/** A "back" veil waiting for the room (the room drops it at once when it has nowhere to land). */
export const backVeil = () => {
  const v = document.getElementById(VEIL_ID);
  return v && v.dataset.dir === "back" && !v.dataset.dropping ? v : null;
};

/** In the room: the veil shrinks onto the board edge-on, then the board turns face up (900ms). */
export async function landVeil(frame: HTMLElement): Promise<boolean> {
  const veil = backVeil();
  if (!veil) return false;
  veil.dataset.claimed = "1";
  const page = veil.getBoundingClientRect();
  const board = frame.getBoundingClientRect();
  // the card is laid in now, edge-on (invisible) until its half starts
  const card = makeCard(frame);
  frame.style.opacity = "0";
  fadeDesk(HALF);
  const fold = veil.animate([{ transform: FLAT }, { transform: onto(page, board, -90) }], {
    duration: HALF,
    easing: EASE_IN,
    fill: "forwards",
  });
  const rise = card.animate(
    [{ transform: "perspective(1400px) rotateY(90deg)" }, { transform: "perspective(1400px) rotateY(0deg)" }],
    {
      duration: HALF,
      delay: HALF - SEAM,
      easing: SETTLE,
      fill: "both",
    },
  );
  chain(fold, rise);
  await fold.finished.catch(() => {});
  veil.remove();
  await rise.finished.catch(() => {});
  frame.style.opacity = "";
  card.remove();
  window.dispatchEvent(new Event("veil:gone"));
  return true;
}

/* ---------------- where to come back to ---------------- */

const KEY = "board-return";
const TTL = 30 * 60 * 1000;

export interface BoardReturn {
  /** the piece's square, refocused on return */
  square: string;
  /** scroll position, relative to the top of #work (layouts differ per mode) */
  offset: number;
  /** viewport + mode it was measured in: restore exactly only in the same layout */
  size: string;
  /** history entry it was saved on (Navigation API key, "" when unsupported) */
  entry: string;
  at: number;
}

/** Parse a stored return; null when missing, broken or older than the TTL. */
export function readReturn(raw: string | null, now = Date.now()): BoardReturn | null {
  if (!raw) return null;
  try {
    const r = JSON.parse(raw) as BoardReturn;
    if (typeof r?.square !== "string" || typeof r.at !== "number" || now - r.at > TTL) return null;
    return r;
  } catch {
    return null;
  }
}

function store(r: BoardReturn | null) {
  try {
    if (r) sessionStorage.setItem(KEY, JSON.stringify(r));
    else sessionStorage.removeItem(KEY);
  } catch {
    /* storage off: Back still works, just without the restore */
  }
}

export function saveReturn(r: Omit<BoardReturn, "at">) {
  const full = { ...r, at: Date.now() };
  if (lastOpen) lastOpen = { ...lastOpen, ret: full };
  store(full);
}

/**
 * The saved return, if the room is being shown again on the entry it was saved
 * from (an expired or broken one is dropped). Call `clearReturn` once it has been
 * used, so a later visit to the same entry (Back from another page much later)
 * does not jump to the board again. Not cleared here: React may run the restore
 * effect twice (development Strict Mode), and the second run must still find it.
 */
export function findReturn(): BoardReturn | null {
  let raw: string | null = null;
  try {
    raw = sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
  const r = readReturn(raw);
  if (!r) {
    if (raw) store(null);
    return null;
  }
  return isReturnEntry(r) ? r : null;
}

/** The return has been used (the board is back in place). */
export const clearReturn = () => store(null);

/* Back / Forward detection: the room restores the board only when it is shown
   again on the very history entry the visitor left from, never after a fresh
   link to the home page. Navigation API entry key where supported; elsewhere,
   "a traversal just happened". */
interface NavEntry {
  key: string;
  url: string | null;
  index: number;
}
interface NavLike {
  currentEntry?: NavEntry | null;
  entries?: () => NavEntry[];
  addEventListener(
    type: "navigate",
    fn: (e: { navigationType: string; destination: { url: string } }) => void,
  ): void;
}
const nav = (): NavLike | undefined =>
  typeof window === "undefined" ? undefined : (window as unknown as { navigation?: NavLike }).navigation;

let traversedAt = -Infinity;
if (typeof window !== "undefined") {
  const n = nav();
  const onNavigate = (type: string, url: string) => {
    if (type === "traverse") traversedAt = performance.now();
    // a new entry other than the game being opened (the skip link's #game-<slug>,
    // another page) means "Back" no longer leads to the board
    if (type !== "push" || !lastOpen) return;
    const u = new URL(url, location.href);
    if (lastOpen.pending && u.pathname === `/work/${lastOpen.slug}` && !u.hash) lastOpen.pending = false;
    else lastOpen = null;
  };
  if (n) n.addEventListener("navigate", (e) => onNavigate(e.navigationType, e.destination.url));
  else window.addEventListener("popstate", () => onNavigate("traverse", location.href));
}

/** Key of the current history entry (Navigation API), "" when unknown. */
export const entryKey = () => nav()?.currentEntry?.key ?? "";

/** Key of the previous history entry (Navigation API), null when unknown. */
export function previousEntryKey(): string | null {
  const n = nav();
  const cur = n?.currentEntry;
  if (!n?.entries || !cur) return null;
  return n.entries()[cur.index - 1]?.key ?? "";
}

/** Path of the previous history entry on this site; null when there is none or it is unknown (no Navigation API). */
export function previousPath(): string | null {
  const n = nav();
  const url = n?.entries?.()[(n.currentEntry?.index ?? 0) - 1]?.url;
  return url ? new URL(url).pathname : null;
}

/** Is the room being shown again on the entry this return was saved from? */
export function isReturnEntry(
  r: Pick<BoardReturn, "entry">,
  key = entryKey(),
  sinceTraverse = performance.now() - traversedAt,
) {
  if (key && r.entry) return key === r.entry;
  return sinceTraverse < 3000;
}

/** The game opened from the board in this tab, and the room entry it was opened from. */
export interface Opened {
  slug: string;
  /** set until the push to the game happens (that navigation must not clear it) */
  pending: boolean;
  /** history.length when it was opened (fallback check without the Navigation API) */
  length: number;
  ret?: BoardReturn;
}
let lastOpen: Opened | null = null;
export const markOpened = (slug: string) => {
  lastOpen = { slug, pending: true, length: window.history.length };
};
/** An opening that never happened (Back mid-flip): forget it and its return. */
export const forgetOpened = () => {
  lastOpen = null;
  clearReturn();
};

/**
 * May "Back to the board" go back in history? Only when the previous entry is the
 * very room entry this game was opened from: with the Navigation API, by key;
 * without it, when the game's entry is the only one added since (history.length).
 * `lastOpen` is also cleared by any other push (see onNavigate). Returns the
 * return to re-save, or null for a plain link.
 */
export function backTarget(
  slug: string,
  prevKey: string | null = previousEntryKey(),
  length = typeof window === "undefined" ? 0 : window.history.length,
  opened: Opened | null = lastOpen,
): BoardReturn | null {
  if (!opened || opened.slug !== slug || !opened.ret) return null;
  if (prevKey !== null && opened.ret.entry) return prevKey === opened.ret.entry ? opened.ret : null;
  return length === opened.length + 1 ? opened.ret : null;
}

/**
 * What "Back to the board" does: "flip" back to the board it was opened from; else
 * "history" when the previous entry is "/" or /study (the visitor lands where they
 * were); else "link", a plain link to the projects.
 */
export function backAction(ret: BoardReturn | null, prevPath: string | null): "flip" | "history" | "link" {
  if (ret) return "flip";
  return prevPath === "/" || prevPath === "/study" ? "history" : "link";
}

/* One click on "Back" is one step back: a second click before the page changes would
   go back twice (off the site) or push a link over the restored page. */
const LEAVE_MS = 3000;
let leavingSince = -Infinity;
/** The case study is on screen (again): its Back link works. */
export const resetLeaving = () => {
  leavingSince = -Infinity;
};

export type BackPlan = { to: "ignore" | "link" | "history" } | { to: "flip"; ret: BoardReturn };

/**
 * What this click on "Back to the board" does. "history" and "flip" start leaving:
 * further clicks are ignored until the page is shown again (resetLeaving) or
 * LEAVE_MS has passed. If the URL has already moved on by then (a slow page still
 * shows the book), the way out is a plain link, never another step back.
 */
export function planBack(slug: string, now = performance.now()): BackPlan {
  if (now - leavingSince < LEAVE_MS) return { to: "ignore" };
  if (window.location.pathname !== `/work/${slug}`) return { to: "link" };
  const ret = backTarget(slug);
  const to = backAction(ret, previousPath());
  if (to === "link") return { to };
  leavingSince = now;
  return ret ? { to: "flip", ret } : { to: "history" };
}

/** Re-arm the restore before going back (it was used up by an earlier return). */
export const rearmReturn = (r: BoardReturn) => store({ ...r, at: Date.now() });

/** Tests only. */
export const _setOpened = (o: Opened | null) => {
  lastOpen = o;
};
