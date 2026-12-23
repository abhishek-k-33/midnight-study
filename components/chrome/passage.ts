/**
 * Between "/" and the Study (design/transitions/SPEC.md §4 and §5, DESIGN.md §8.5).
 * Client-only DOM helpers, no React, loaded by PassageLink. One inert element on <body>
 * survives the page change. The fade: a night over everything. The door: a still copy of
 * "/" with, over it, the whole room behind the door's opening; the opening grows to the
 * edges of the screen while the real Study loads underneath, so nothing ever goes dark.
 *
 * It never outlives its time limit, Back, or the page itself (bfcache). It belongs to
 * no route, so it does not matter that React keeps the old page mounted but hidden.
 */

import {
  CANCEL_MS,
  canUncover,
  landing,
  onBreak,
  timesFor,
  walkIn,
  zoomed,
  type Box,
  type Way,
} from "@/lib/home/passage";
import heroStill from "@/assets/room/hero-1920.avif";
import { REDUCED_QUERY, WIDE_QUERY } from "@/lib/motion/modes";

/** --ease-out (globals.css) */
const EASE_OUT = "cubic-bezier(0.25, 0.6, 0.3, 1)";

let room: HTMLImageElement | null = null;
/** Fetch the still of the whole room (27 KB) before it is needed. No AVIF, no picture: the fade. */
export async function prepare() {
  if (!room) {
    room = new Image();
    room.alt = "";
    room.src = heroStill.src;
  }
  await room.decode().catch(() => {});
}

/** The door's picture on "/" (StudyDoor), when it is on screen and loaded. */
function doorPicture() {
  const frame = document.querySelector<HTMLElement>("[data-door-picture]");
  const img = frame?.querySelector("img");
  return frame?.getClientRects().length && img?.complete && img.naturalWidth ? { frame, img } : null;
}
/** At least half of it: the header switch also works from further down the page. */
function inSight(frame: HTMLElement) {
  const r = frame.getBoundingClientRect();
  return Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0) >= r.height / 2;
}

/** The opening inside the frame's border, and how far its picture is zoomed (hover, press). */
function opening({ frame, img }: { frame: HTMLElement; img: HTMLElement }): { box: Box; zoom: number } {
  const r = frame.getBoundingClientRect();
  return {
    box: {
      x: r.left + frame.clientLeft,
      y: r.top + frame.clientTop,
      w: frame.clientWidth,
      h: frame.clientHeight,
    },
    zoom: new DOMMatrix(getComputedStyle(img).transform).a,
  };
}

function div(className: string, parent: HTMLElement) {
  const el = document.createElement("div");
  el.className = className;
  parent.append(el);
  return el;
}

const hold = { fill: "both" } as const;

/** A still copy of "/" as it is on screen, so the Study can load underneath meanwhile. */
function copyPage(root: HTMLElement) {
  const page = document.querySelector<HTMLElement>(".home");
  if (!page) return;
  const el = div("passage__page", root);
  const copy = page.cloneNode(true) as HTMLElement;
  // no second owner for an id (the router and #links look them up)
  copy.removeAttribute("id");
  copy.querySelectorAll("[id]").forEach((e) => e.removeAttribute("id"));
  copy.querySelectorAll("[data-door-picture], [data-study-door]").forEach((e) => {
    e.removeAttribute("data-door-picture");
    e.removeAttribute("data-study-door");
  });
  el.append(copy);
  el.scrollTop = window.scrollY;
}

/** The whole room, seen through the door's opening, which grows to the edges of the screen. */
function openDoor(
  door: { frame: HTMLElement; img: HTMLImageElement },
  still: HTMLImageElement,
  root: HTMLElement,
  ms: number,
) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const { box, zoom } = opening(door);
  const [ox, oy] = getComputedStyle(door.img).transformOrigin.split(" ").map(parseFloat);
  const land = landing(vw, vh);
  const r = parseFloat(getComputedStyle(door.frame).borderTopLeftRadius) - door.frame.clientLeft;
  const walk = walkIn({ opening: box, picture: zoomed(box, zoom, ox, oy), radius: r }, land, vw, vh);

  const el = div("passage__room", root);
  el.style.borderRadius = walk.radius;
  const stage = div("passage__stage", el);
  stage.style.width = `${land.frame.w}px`;
  stage.style.height = `${land.frame.h}px`;
  stage.append(still.cloneNode());
  // the part the door shows, with the door's own shade, which lifts as the visitor walks in
  const part = div("passage__picture", stage);
  Object.assign(part.style, {
    left: `${land.door.x - land.frame.x}px`,
    top: `${land.door.y - land.frame.y}px`,
    width: `${land.door.w}px`,
    height: `${land.door.h}px`,
  });
  const veil = div("home-door__veil", part);
  const shade = Number(getComputedStyle(door.frame.querySelector(".home-door__veil") ?? veil).opacity);
  // transforms only, eased in the keyframes: it keeps moving while the Study is being built
  const o = { duration: ms, ...hold };
  return [
    el.animate({ transform: walk.opening }, o),
    stage.animate({ transform: walk.room }, o),
    veil.animate({ opacity: [shade, 0] }, o),
  ];
}

/** Is the new page up? The room: its camera has written a transform; "/": at its top. */
function arrived(path: string): boolean {
  if (location.pathname !== path) return false;
  if (path !== "/") return !!document.querySelector(".room[data-ready]");
  return !!document.querySelector(".home")?.getClientRects().length && window.scrollY < 1;
}
/** What must stand still before the page is uncovered. */
const pose = () =>
  `${window.scrollY} ${document.querySelector<HTMLElement>(".room__world")?.style.transform}`;

let running = false;

/**
 * Go to `href` behind the night; `go` changes the page. False: not here (a phone, a
 * tablet, a short window), follow the link as usual. While one is running every other
 * click is ignored. `cancelled`: the visitor stays after all.
 */
export function cross(way: Way, href: string, go: () => void, cancelled?: () => void): boolean {
  if (running) return true;
  if (!window.matchMedia(WIDE_QUERY).matches) return false;
  const reduced = window.matchMedia(REDUCED_QUERY).matches;
  const seen = way === "door" && !reduced && room?.complete && room.naturalWidth ? doorPicture() : null;
  const door = seen && inSight(seen.frame) ? seen : null;
  const t = timesFor(door || reduced ? way : "fade", reduced);
  const path = new URL(href, location.href).pathname;

  running = true;
  const root = document.createElement("div");
  root.className = "passage no-print";
  root.setAttribute("aria-hidden", "true");
  root.inert = true;
  const night = div("passage__night", root);
  document.body.append(root);
  if (!door) night.animate({ opacity: [0, 1] }, { duration: t.cover, easing: EASE_OUT, ...hold });
  let walk: Animation[] = [];

  const start = performance.now();
  let pushed = false;
  let ending = false;
  let raf = 0;
  const timers: number[] = [];
  const events = new AbortController();
  const on = { capture: true, signal: events.signal };

  const remove = () => {
    root.remove();
    timers.forEach((id) => window.clearTimeout(id));
    cancelAnimationFrame(raf);
    events.abort();
    running = false;
  };
  /** From here on nothing waits any more: the layers go, in `ms`. */
  const end = (ms: number, leave: () => void) => {
    if (ending) return;
    ending = true;
    timers.forEach((id) => window.clearTimeout(id));
    cancelAnimationFrame(raf);
    // (a timer, not the animation's end: a hidden tab runs no animations)
    timers.push(window.setTimeout(remove, ms));
    leave();
  };
  const fadeOut = () =>
    end(t.out, () => root.animate({ opacity: [1, 0] }, { duration: t.out, easing: EASE_OUT, ...hold }));
  /** Not going after all: the door closes again. */
  const cancel = () =>
    end(CANCEL_MS, () => {
      for (const a of walk) a.updatePlaybackRate(-Math.max(1, Number(a.currentTime ?? 0) / CANCEL_MS));
      const o = { duration: CANCEL_MS, easing: EASE_OUT, ...hold };
      if (!door) night.animate({ opacity: [Number(getComputedStyle(night).opacity), 0] }, o);
      cancelled?.();
    });
  const stop = (by: "escape" | "back") => {
    const what = onBreak(by, pushed);
    if (what === "cancel") cancel();
    else if (what === "drop") fadeOut();
  };

  let readyAt: number | null = null;
  let last = "";
  let frames = 0;
  const watch = () => {
    const now = performance.now();
    if (arrived(path)) {
      readyAt ??= now;
      const p = pose();
      frames = p === last ? frames + 1 : 0;
      last = p;
    } else {
      readyAt = null;
      frames = 0;
    }
    if (canUncover(t, now - start, readyAt === null ? null : now - readyAt, frames)) fadeOut();
    else raf = requestAnimationFrame(watch);
  };

  timers.push(
    window.setTimeout(() => {
      pushed = true;
      go();
      raf = requestAnimationFrame(watch);
    }, t.push),
    window.setTimeout(fadeOut, t.limit - t.out),
  );
  window.addEventListener("popstate", () => stop("back"), on);
  window.addEventListener("keydown", (e) => e.key === "Escape" && stop("escape"), on);
  // a page kept by the browser for Back (bfcache) must not come back covered
  window.addEventListener("pagehide", remove, on);
  // the layers let the pointer through: a second click must not reach either page
  window.addEventListener(
    "click",
    (e) => {
      if (ending) return;
      e.preventDefault();
      e.stopPropagation();
    },
    on,
  );
  // the room would land in the wrong place: the night takes over
  window.addEventListener(
    "resize",
    () => {
      if (!ending && door) night.animate({ opacity: 1 }, { duration: 80, ...hold });
    },
    on,
  );
  // last: whatever goes wrong here, the limit above still ends it
  if (door && room) {
    copyPage(root);
    walk = openDoor(door, room, root, t.arrive);
    root.append(night);
  }
  return true;
}
