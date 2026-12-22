/**
 * Between "/" and the Study (design/transitions/SPEC.md §4 and §5, DESIGN.md §8.5).
 * Client-only DOM helpers, no React, loaded by PassageLink on hover or focus. One inert
 * element on <body> survives the page change: the night over everything and, for the
 * door, a copy of its picture that grows to where the Study shows that part of the room.
 * They share a parent so they fade out as one (two fades would dim the picture half-way).
 *
 * It never outlives its time limit, Back, or the page itself (bfcache). It belongs to
 * no route, so it does not matter that React keeps the old page mounted but hidden.
 */

import {
  CANCEL_MS,
  canUncover,
  doorEnd,
  onBreak,
  onto,
  timesFor,
  type Box,
  type Way,
} from "@/lib/home/passage";
import { REDUCED_QUERY, WIDE_QUERY } from "@/lib/motion/modes";

/** --ease-out (globals.css) */
const EASE_OUT = "cubic-bezier(0.25, 0.6, 0.3, 1)";
/** The walk in: half of the way is left when the page has gone dark, so it is seen
    moving until the Study is there (--ease-settle is nearly done by then). */
const WALK = "cubic-bezier(0.35, 0.05, 0.15, 1)";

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

const still = { fill: "both" } as const;

/** The picture's copy, laid out where it lands and moved back onto the door. */
function makePicture(
  door: { frame: HTMLElement; img: HTMLImageElement },
  root: HTMLElement,
  ms: number,
  cover: number,
) {
  const end = doorEnd(window.innerWidth, window.innerHeight);
  const from = opening(door);
  const el = div("passage__picture", root);
  Object.assign(el.style, {
    left: `${end.x}px`,
    top: `${end.y}px`,
    width: `${end.w}px`,
    height: `${end.h}px`,
  });
  // the opening's round corners (inside the border), the same size on the door when it starts
  const r = parseFloat(getComputedStyle(door.frame).borderTopLeftRadius) - door.frame.clientLeft;
  const corner = `${(r * end.w) / from.box.w}px`;
  el.style.borderRadius = `${corner} ${corner} 0 0`;
  const img = new Image();
  img.alt = "";
  img.decoding = "sync";
  img.src = door.img.currentSrc;
  img.style.transformOrigin = getComputedStyle(door.img)
    .transformOrigin.split(" ")
    .map((v, i) => `${(100 * parseFloat(v)) / (i ? from.box.h : from.box.w)}%`)
    .join(" ");
  el.append(img);
  // the door's own shade over the picture lifts as the visitor walks in
  const veil = div("home-door__veil", el);
  const shade = Number(getComputedStyle(door.frame.querySelector(".home-door__veil") ?? veil).opacity);
  veil.animate({ opacity: [shade, 0] }, { duration: cover, easing: EASE_OUT, ...still });
  el.animate({ transform: [onto(end, from.box), "none"] }, { duration: ms, easing: WALK, ...still });
  img.animate({ transform: [`scale(${from.zoom})`, "none"] }, { duration: ms, easing: WALK, ...still });
  return { el, img, end };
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
  const seen = way === "door" && !reduced ? doorPicture() : null;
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
  night.animate({ opacity: [0, 1] }, { duration: t.cover, easing: EASE_OUT, ...still });
  let picture: ReturnType<typeof makePicture> | null = null;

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
    end(t.out, () => root.animate({ opacity: [1, 0] }, { duration: t.out, easing: EASE_OUT, ...still }));
  /** Not going after all: the picture returns to the door, if that is still there. */
  const cancel = () =>
    end(CANCEL_MS, () => {
      const o = { duration: CANCEL_MS, easing: EASE_OUT, ...still };
      night.animate({ opacity: [Number(getComputedStyle(night).opacity), 0] }, o);
      const back = doorPicture();
      if (picture && back) {
        const to = opening(back);
        picture.el.animate(
          { transform: [getComputedStyle(picture.el).transform, onto(picture.end, to.box)] },
          o,
        );
        picture.img.animate({ transform: [getComputedStyle(picture.img).transform, `scale(${to.zoom})`] }, o);
      } else picture?.el.animate({ opacity: [1, 0] }, o);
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
  // the picture would land in the wrong place: the night alone goes on
  window.addEventListener(
    "resize",
    () => {
      if (!ending) picture?.el.animate({ opacity: 0 }, { duration: 120, ...still });
    },
    on,
  );
  // last: whatever goes wrong here, the limit above still ends it
  if (door) picture = makePicture(door, root, t.arrive, t.cover);
  return true;
}
