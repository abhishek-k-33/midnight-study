"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { useMotion } from "@/components/motion/MotionProvider";
import type { MotionMode } from "@/lib/motion/modes";
import {
  BOOK_STATE_KEY,
  bookDialogId,
  bookFromState,
  flightFrom,
  liftPerspective,
  shelfKey,
  SHOW_SCENE_EVENT,
  type ShelfBook,
} from "@/lib/room/shelf";

type How = "user" | "history" | "hide";

const SETTLE = "cubic-bezier(0.2, 0.8, 0.2, 1)";
const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';
const PAGE = "cubic-bezier(0.45, 0, 0.2, 1)";

/**
 * The About bookshelf (DESIGN.md §5.10): a toolbar of book spines (one tab
 * stop; Left/Right/Home/End move along the shelf), and the controller of the
 * book dialogs AboutScene renders on the server.
 *
 * A spine opens its book: a native modal <dialog> (focus stays inside, Escape
 * and the Close button close it, focus goes back to the spine). Opening adds
 * one history entry (same URL, BOOK_STATE_KEY in its state), so Back closes the
 * book and Forward opens it again; closing it any other way steps back over
 * that entry, so history never fills up with books.
 *
 *  camera   the book flies off the shelf turning from its spine to its cover
 *           (700ms settle), then the cover opens like a page (800ms), with a
 *           moving shadow on the page under it. Close reverses it (~550ms).
 *  stack    the open book rises as a sheet (320ms).
 *  reduced  instant.
 *
 * Without JS the spines still open their dialogs (command="show-modal", invoker
 * commands); with JS the click is ours (preventDefault cancels the command).
 */
/** `children`: inside the case, after the books (About: Mero on its crown, stack layouts). */
export function Bookshelf({ books, children }: { books: ShelfBook[]; children?: ReactNode }) {
  const { mode, lenis } = useMotion();
  /** the spine with keyboard focus (roving tabindex), null when focus is outside */
  const [focused, setFocused] = useState<number | null>(null);
  /** the last spine used: Tab comes back to it */
  const [last, setLast] = useState(0);
  /** the Steel Ball Run note, shown by a click / tap (hover and focus show it in CSS) */
  const [said, setSaid] = useState(false);
  /** Escape hid the note: it stays hidden until the pointer leaves it / focus moves on */
  const [hushed, setHushed] = useState(false);
  const sbrSlot = useRef<HTMLSpanElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const ctl = useRef<{ open: (id: string) => void; modeChanged: () => void } | null>(null);

  // latest mode / Lenis for the controller (it lives for the whole mount)
  const modeRef = useRef<MotionMode>(mode);
  const lenisRef = useRef(lenis);
  useEffect(() => {
    modeRef.current = mode;
    lenisRef.current = lenis;
  }, [mode, lenis]);

  const ids = books.filter((b) => b.kind !== "sbr").map((b) => b.id);
  const idsKey = ids.join(" ");

  useLayoutEffect(() => {
    const ids = idsKey.split(" ");
    const shelf = root.current;
    const dialogs = ids
      .map((id) => document.getElementById(bookDialogId(id)))
      .filter((d): d is HTMLDialogElement => d instanceof HTMLDialogElement);
    const dlg = (id: string) => dialogs.find((d) => d.id === bookDialogId(id)) ?? null;
    const spineOf = (id: string) => shelf?.querySelector<HTMLElement>(`[data-book="${id}"]`) ?? null;

    let current: string | null = null;
    let reason: How = "user";
    let closing = false;
    let pendingBack = false;
    let backTimer = 0;
    /** when the open book was opened, and in what layout (mode, window size) */
    let openedAt = 0;
    let openedAs = "";
    /** Forward pressed during the close of the same book: open it again after */
    let reopen: string | null = null;
    /** the press that started a click was on the dim room round the book */
    let downOutside = false;
    /** run once the back step of a close has landed (the browser puts back the
     *  scroll it saved for that entry, which may be from another layout) */
    let afterBack: (() => void) | null = null;
    const layout = () => `${modeRef.current} ${window.innerWidth}x${window.innerHeight}`;
    let running: Animation[] = [];
    const stop = () => {
      running.forEach((a) => a.cancel());
      running = [];
    };
    const run = (el: Element | null | undefined, frames: Keyframe[], opts: KeyframeAnimationOptions) => {
      if (!el) return;
      running.push(el.animate(frames, opts));
    };

    /* ---------- animations ---------- */
    const parts = (d: HTMLDialogElement) => ({
      book: d.querySelector<HTMLElement>(".tome__book"),
      stage: d.querySelector<HTMLElement>(".tome__stage"),
      closed: d.querySelector<HTMLElement>(".tome__closed"),
      /** the closed book's flat faces: anything fading in it fades here (see SHOWN) */
      covers: d.querySelectorAll<HTMLElement>(".tome__front, .tome__inside"),
      lid: d.querySelector<HTMLElement>(".tome__lid"),
      face: d.querySelector<HTMLElement>(".tome__spineface"),
      shade: d.querySelector<HTMLElement>(".tome__shade"),
      close: d.querySelector<HTMLElement>(".tome__close"),
    });
    const visible = (r: DOMRect) =>
      r.width > 0 && r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
    /** Shows the closed book (hidden in CSS) for a flight. Visibility, never opacity:
     *  an opacity animation on its preserve-3d box, even 1 → 1, makes the browser
     *  flatten it, so the spine face vanishes and the lid turns as a squashed card. */
    const SHOWN: Keyframe[] = [{ visibility: "visible" }, { visibility: "visible" }];
    /** a perspective that keeps the turning lid on screen (lib/room/shelf.ts liftPerspective) */
    const fitStage = (stage: HTMLElement, st: DOMRect) => {
      const perspective = liftPerspective(st.width / 2, st.height, window.innerHeight - 16);
      stage.style.perspective = `${perspective}px`;
      // the flight is seen from here (perspective-origin: the stage's centre)
      return { perspective, originX: st.left + st.width / 2, originY: st.top + st.height / 2 };
    };
    const T = (x: number, y: number, s: number, r: number) =>
      `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${s.toFixed(4)}) rotateY(${r}deg)`;

    /** camera: the flight from the spine; false when it cannot run (no spine on screen) */
    const flyOpen = (d: HTMLDialogElement, spine: HTMLElement | null) => {
      const p = parts(d);
      if (!spine || !p.stage || !p.closed || !p.book) return false;
      const s = spine.getBoundingClientRect();
      if (!visible(s)) return false;
      const st = p.stage.getBoundingClientRect();
      const view = fitStage(p.stage, st);
      const f = flightFrom(
        s,
        {
          left: st.left + st.width / 2,
          top: st.top,
          width: st.width / 2,
          height: st.height,
        },
        view,
      );
      p.closed.style.setProperty("--thick", `${f.thick.toFixed(1)}px`);
      spine.toggleAttribute("data-out", true);
      const FLY = 700;
      const FLIP = 800;
      run(d, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, pseudoElement: "::backdrop" });
      const at = (ms: number) => ms / (FLY + FLIP);
      // the lid lands on the left page, then fades into it (its inside face
      // looks like that page, so nothing pops in)
      run(p.closed, SHOWN, { duration: FLY + FLIP });
      p.covers.forEach((el) =>
        run(
          el,
          [
            { opacity: 1 },
            { opacity: 1, offset: at(FLY + FLIP * 0.86), easing: "cubic-bezier(0, 0, 0.3, 1)" },
            { opacity: 0 },
          ],
          { duration: FLY + FLIP },
        ),
      );
      run(p.closed, [{ transform: T(f.x, f.y, f.scale, 90) }, { transform: T(0, 0, 1, 0) }], {
        duration: FLY,
        easing: SETTLE,
        fill: "forwards",
      });
      run(p.face, [{ opacity: 1 }, { opacity: 1 }], { duration: FLY });
      run(p.lid, [{ transform: "rotateY(0deg)" }, { transform: "rotateY(-180deg)" }], {
        duration: FLIP,
        delay: FLY,
        easing: PAGE,
        fill: "backwards",
      });
      // the spread shows under the lid: its right half as the cover lifts, the
      // whole of it at once when the lid is past upright (the lid's opaque inside
      // face then hides the left page until it lands), so the room never shows
      // through a half-revealed page
      const half = "inset(-2% -2% -2% 50%)";
      const whole = "inset(-2% -2% -2% -2%)";
      run(
        p.book,
        [
          { opacity: 0, clipPath: half },
          { opacity: 0, clipPath: half, offset: at(FLY) },
          { opacity: 1, clipPath: half, offset: at(FLY) },
          { opacity: 1, clipPath: half, offset: at(FLY + FLIP * 0.5) },
          { opacity: 1, clipPath: whole, offset: at(FLY + FLIP * 0.5) + 0.001 },
          { opacity: 1, clipPath: whole },
        ],
        { duration: FLY + FLIP },
      );
      // the moving shadow: the lifting cover darkens the page under it, sweeping off to the gutter
      run(
        p.shade,
        [
          { opacity: 0, backgroundPosition: "100% 0" },
          { opacity: 0.9, backgroundPosition: "60% 0", offset: 0.35 },
          { opacity: 0, backgroundPosition: "0% 0" },
        ],
        { duration: FLIP, delay: FLY, easing: PAGE, fill: "backwards" },
      );
      // the Close pill: in as the cover opens (it is focusable from the start;
      // Tab during the flight ends the flight at once, see onKey)
      run(
        p.close,
        [
          { opacity: 0 },
          { opacity: 0, offset: at(FLY) },
          { opacity: 1, offset: at(FLY + 300) },
          { opacity: 1 },
        ],
        {
          duration: FLY + FLIP,
        },
      );
      return true;
    };

    /** camera: back onto the shelf; null when it cannot run */
    const flyClose = (d: HTMLDialogElement, spine: HTMLElement | null) => {
      const p = parts(d);
      // only into a gap: a spine still on the shelf gets no second copy flying in
      if (!spine?.hasAttribute("data-out") || !p.stage || !p.closed || !p.book) return null;
      const s = spine.getBoundingClientRect();
      if (!visible(s)) return null;
      const st = p.stage.getBoundingClientRect();
      const view = fitStage(p.stage, st);
      const f = flightFrom(
        s,
        {
          left: st.left + st.width / 2,
          top: st.top,
          width: st.width / 2,
          height: st.height,
        },
        view,
      );
      p.closed.style.setProperty("--thick", `${f.thick.toFixed(1)}px`);
      const SHUT = 260;
      const FLY = 300;
      const all = { fill: "forwards" as const };
      run(p.close, [{ opacity: 1 }, { opacity: 0 }], { duration: 120, ...all });
      run(p.closed, SHOWN, { duration: SHUT + FLY, ...all });
      // into the slot spine first: off to the side of the eye, the turned book
      // would still show a sliver of its cover over the next spine, which would
      // vanish at the handover; it fades as the book slides in
      p.covers.forEach((el) =>
        run(
          el,
          [{ opacity: 1 }, { opacity: 1, offset: (SHUT + FLY * 0.55) / (SHUT + FLY) }, { opacity: 0 }],
          {
            duration: SHUT + FLY,
            ...all,
          },
        ),
      );
      run(p.lid, [{ transform: "rotateY(-180deg)" }, { transform: "rotateY(0deg)" }], {
        duration: SHUT,
        easing: PAGE,
        ...all,
      });
      run(
        p.book,
        [
          { opacity: 1, clipPath: "inset(-2% -2% -2% -2%)" },
          { opacity: 1, clipPath: "inset(-2% -2% -2% 50%)", offset: 0.55 },
          { opacity: 0, clipPath: "inset(-2% -2% -2% 50%)", offset: 0.999 },
          { opacity: 0, clipPath: "inset(-2% -2% -2% 50%)" },
        ],
        { duration: SHUT, ...all },
      );
      run(p.face, [{ opacity: 0 }, { opacity: 1 }], { duration: 1, delay: SHUT, ...all });
      run(p.closed, [{ transform: T(0, 0, 1, 0) }, { transform: T(f.x, f.y, f.scale, 90) }], {
        duration: FLY,
        delay: SHUT,
        easing: "cubic-bezier(0.5, 0, 0.6, 1)",
        ...all,
      });
      run(d, [{ opacity: 1 }, { opacity: 0 }], { duration: SHUT + FLY, pseudoElement: "::backdrop", ...all });
      return Promise.all(running.map((a) => a.finished));
    };

    const sheetOpen = (d: HTMLDialogElement) => {
      const p = parts(d);
      run(d, [{ opacity: 0 }, { opacity: 1 }], { duration: 240, pseudoElement: "::backdrop" });
      run(
        p.book,
        [
          { opacity: 0, transform: "translateY(28px)" },
          { opacity: 1, transform: "none" },
        ],
        {
          duration: 320,
          easing: SETTLE,
        },
      );
      run(p.close, [{ opacity: 0 }, { opacity: 1 }], { duration: 320 });
    };
    const sheetClose = (d: HTMLDialogElement) => {
      const p = parts(d);
      const o = { duration: 200, easing: "ease-in", fill: "forwards" as const };
      run(d, [{ opacity: 1 }, { opacity: 0 }], { ...o, pseudoElement: "::backdrop" });
      run(
        p.book,
        [
          { opacity: 1, transform: "none" },
          { opacity: 0, transform: "translateY(20px)" },
        ],
        o,
      );
      run(p.close, [{ opacity: 1 }, { opacity: 0 }], o);
      return Promise.all(running.map((a) => a.finished));
    };

    /* ---------- "continued" cue: the chapter page scrolls (spread only) ---------- */
    const cue = (d: HTMLDialogElement) => {
      const read = d.querySelector<HTMLElement>(".tome__read");
      const page = read?.closest(".tome__page");
      if (!read || !page) return;
      page.toggleAttribute("data-more", read.scrollHeight - read.scrollTop - read.clientHeight > 4);
    };
    let cueFrame = 0;
    const cueSoon = () => {
      if (cueFrame) return;
      cueFrame = window.requestAnimationFrame(() => {
        cueFrame = 0;
        const d = current ? dlg(current) : null;
        if (d) cue(d);
      });
    };
    const onReadScroll = () => cueSoon();
    let keepTimer = 0;
    const onResize = () => {
      if (current) return cueSoon();
      // stack / reduced: a spine with focus stays on screen through a resize
      // (camera: the room keeps its scene itself, RoomMotion)
      window.clearTimeout(keepTimer);
      keepTimer = window.setTimeout(() => {
        const a = document.activeElement;
        if (modeRef.current === "camera" || !(a instanceof HTMLElement) || !shelf?.contains(a)) return;
        if (!visible(a.getBoundingClientRect())) a.scrollIntoView({ block: "center", behavior: "instant" });
      }, 250);
    };

    /* ---------- open / close ---------- */
    const open = (id: string, how: How) => {
      // a close is still stepping back over its history entry: wait for it
      if (pendingBack || closing || current === id) return;
      const d = dlg(id);
      if (!d) return;
      current = id;
      reason = "user";
      reopen = null;
      openedAt = performance.now();
      openedAs = layout();
      if (how === "user") window.history.pushState({ [BOOK_STATE_KEY]: id }, "");
      lenisRef.current?.stop();
      stop();
      if (!d.open) d.showModal();
      const read = d.querySelector<HTMLElement>("[data-autofocus]");
      if (read) {
        read.scrollTop = 0;
        read.focus({ preventScroll: true });
      }
      cue(d);
      const m = modeRef.current;
      // camera: the book is off the shelf however it was opened (a flight, or
      // Forward / a reload / the browser before hydration), so it can fly back
      // into its gap
      if (m === "camera") spineOf(id)?.toggleAttribute("data-out", true);
      if (m === "reduced") return;
      if (m === "camera" && how === "user" && flyOpen(d, spineOf(id))) return;
      sheetOpen(d);
    };

    const close = (how: How) => {
      const id = current;
      // (hiding wins over a close already under way)
      if (!id || (closing && how !== "hide")) return;
      const d = dlg(id);
      if (!d) return;
      reason = how;
      const done = () => {
        closing = false;
        // the spine comes back exactly where the book landed, at rest: closing
        // the dialog focuses it, and Back then moves focus away for a moment,
        // so its focus / hover pose waits until focus has settled (onClose)
        if (d.open) {
          const spine = spineOf(id);
          spine?.toggleAttribute("data-landing", true);
          // back on the shelf in the same frame the book goes (the close event,
          // where onClose runs, comes a task later: a frame with neither)
          spine?.removeAttribute("data-out");
          d.close(); // → onClose does the rest
        }
        stop();
      };
      if (how === "hide" || modeRef.current === "reduced") return done();
      closing = true;
      stop();
      const spine = spineOf(id);
      const anim = (modeRef.current === "camera" && flyClose(d, spine)) || sheetClose(d);
      // let the landed pose be painted once before the spine takes over (the
      // finished promise settles before the frame that reaches the end is drawn)
      // (only if this close is still the one under way: a hide may have won meanwhile)
      const land = () =>
        requestAnimationFrame(() => requestAnimationFrame(() => closing && current === id && done()));
      anim.then(land, done);
    };

    const onClose = (e: Event) => {
      const d = e.currentTarget as HTMLDialogElement;
      // d.open: a late close event of a book opened again since (e.g. the
      // effect ran again in Strict Mode with the book on the history entry)
      if (d.open || !current || d.id !== bookDialogId(current)) return;
      const id = current;
      const how = reason;
      current = null;
      closing = false;
      reason = "user";
      stop();
      lenisRef.current?.start();
      const spine = spineOf(id);
      spine?.removeAttribute("data-out");
      // focus has settled on the spine: let its focus / hover pose slide out (CSS transition)
      const settle = () => requestAnimationFrame(() => spine?.removeAttribute("data-landing"));
      if (reopen === id) {
        spine?.removeAttribute("data-landing");
        // Back then Forward while it was closing (whoever closed it): the
        // entry wants it open, so it stays on that entry and opens again
        reopen = null;
        open(id, "history");
        return;
      }
      let stepping = false;
      if (how !== "history" && how !== "hide" && bookFromState(window.history.state, ids) === id) {
        // step back over the entry this book added (its popstate is ours, see onPop)
        stepping = true;
        pendingBack = true;
        window.clearTimeout(backTimer);
        backTimer = window.setTimeout(() => {
          pendingBack = false;
          landed();
        }, 1000);
        window.history.back();
      }
      if (how === "hide" || !spine) {
        spine?.removeAttribute("data-landing");
        return;
      }
      spine.focus({ preventScroll: true });
      // the layout changed under the open book (a resize, a mode switch): the
      // page may have moved anywhere meanwhile, so go back to the shelf
      const moved = openedAs !== layout();
      const anchor = () => {
        if (modeRef.current === "camera") {
          if (moved) window.dispatchEvent(new CustomEvent(SHOW_SCENE_EVENT, { detail: "about" }));
        } else if (moved || !visible(spine.getBoundingClientRect())) {
          spine.scrollIntoView({ block: "center", behavior: "instant" });
        }
        // the step back over the book's entry is a same-page traversal: the browser
        // drops focus (to <body>, or onto the #about target): give it back to the spine
        const a = document.activeElement;
        if (spine.isConnected && (!a || a === document.body || (a !== spine && a.contains(spine))))
          spine.focus({ preventScroll: true });
        settle();
      };
      if (stepping) afterBack = anchor;
      else anchor();
    };
    const landed = () => {
      const f = afterBack;
      afterBack = null;
      // (after the browser's own scroll restore, which follows the popstate)
      if (f) window.requestAnimationFrame(f);
    };
    // Escape: ours, so the book can fly back (a second quick Escape closes at once: onClose)
    const onCancel = (e: Event) => {
      e.preventDefault();
      close("user");
    };
    // the Close button, and a click on the dim room around the book
    const onClick = (e: MouseEvent) => {
      const t = e.target as Element | null;
      if (!t) return;
      if (t.closest("[data-close]")) {
        e.preventDefault();
        close("user");
        return;
      }
      // the room round the book: only a whole click there (press and release),
      // and not the second click of a double click that opened the book
      if (!t.closest(".tome__book") && downOutside && performance.now() - openedAt > 450) {
        e.preventDefault();
        close("user");
      }
    };
    const onDown = (e: PointerEvent) => {
      downOutside = !(e.target as Element | null)?.closest(".tome__book, [data-close]");
    };
    // Tab wraps inside the open book (the modal already makes the page inert;
    // this keeps focus off the browser's own toolbar between the two ends)
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Tab" || e.altKey || e.ctrlKey || e.metaKey) return;
      // Tab during the opening flight: the book lands at once, so the next stop
      // (the Close pill) is never focused while still invisible
      if (running.length && !closing) running.forEach((a) => a.finish());
      const d = e.currentTarget as HTMLDialogElement;
      const stops = [...d.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (el) => el.getClientRects().length > 0,
      );
      if (!stops.length) return;
      const first = stops[0];
      const last = stops[stops.length - 1];
      const a = document.activeElement;
      if (e.shiftKey ? a === first || !d.contains(a) : a === last || !d.contains(a)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    };
    const onPop = (e: PopStateEvent) => {
      if (pendingBack) {
        pendingBack = false;
        window.clearTimeout(backTimer);
        landed();
        return;
      }
      const id = bookFromState(e.state, ids);
      if (closing && current) {
        // the book is on its way back to the shelf: Forward to it opens it
        // again once it is there; Back again just lets it go
        reopen = id === current ? id : null;
        if (!id || id === current) return;
      }
      if (id && id !== current) {
        if (current) {
          const old = current;
          close("hide");
          current = null;
          spineOf(old)?.removeAttribute("data-out");
          spineOf(old)?.removeAttribute("data-landing");
        }
        open(id, "history");
      } else if (!id && current) close("history");
    };

    dialogs.forEach((d) => {
      d.addEventListener("close", onClose);
      d.addEventListener("cancel", onCancel);
      d.addEventListener("click", onClick);
      d.addEventListener("keydown", onKey);
      d.addEventListener("pointerdown", onDown);
      d.querySelector(".tome__read")?.addEventListener("scroll", onReadScroll, { passive: true });
    });
    window.addEventListener("popstate", onPop);
    window.addEventListener("resize", onResize);
    ctl.current = {
      open: (id) => open(id, "user"),
      // the mode changed (a resize across 1024px, reduced motion switched):
      // the open / close animations of the old mode end at once
      modeChanged: () => {
        if (!running.length) return;
        if (closing) running.forEach((a) => a.finish());
        else stop();
      },
    };

    // shown again on an entry with an open book (Back from a page a book linked
    // to; a reload): open it, without the flight
    const initial = bookFromState(window.history.state, ids);
    // (or one the browser opened itself before this ran: invoker commands)
    const already = initial ?? ids.find((id) => dlg(id)?.open);
    if (already) open(already, "history");

    return () => {
      // hidden (cacheComponents keeps the page mounted) or unmounted: a modal
      // left open would make the next page inert
      if (current) {
        close("hide");
        lenisRef.current?.start();
      }
      ctl.current = null;
      window.clearTimeout(backTimer);
      dialogs.forEach((d) => {
        d.removeEventListener("close", onClose);
        d.removeEventListener("cancel", onCancel);
        d.removeEventListener("click", onClick);
        d.removeEventListener("keydown", onKey);
        d.removeEventListener("pointerdown", onDown);
        d.querySelector(".tome__read")?.removeEventListener("scroll", onReadScroll);
      });
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("resize", onResize);
      window.cancelAnimationFrame(cueFrame);
      window.clearTimeout(keepTimer);
      shelf?.querySelectorAll("[data-out], [data-landing]").forEach((s) => {
        s.removeAttribute("data-out");
        s.removeAttribute("data-landing");
      });
    };
  }, [idsKey]);

  useEffect(() => {
    ctl.current?.modeChanged();
  }, [mode]);

  useEffect(() => {
    if (!said) return;
    const t = window.setTimeout(() => setSaid(false), 3600);
    return () => window.clearTimeout(t);
  }, [said]);

  /* The note is dismissable (WCAG 1.4.13): Escape hides it however it is open
     (hover, focus, a tap), and a tap / click anywhere else closes a tapped one. */
  useEffect(() => {
    const slot = sbrSlot.current;
    if (!slot) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (!said && !slot.matches(":hover") && !slot.querySelector(".spine:focus-visible")) return;
      setSaid(false);
      setHushed(true);
    };
    const onDown = (e: PointerEvent) => {
      if (said && !slot.contains(e.target as Node | null)) setSaid(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [said]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    // Alt+Arrow (history), Ctrl+Home/End (page) and the like are not ours
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const k = shelfKey(e.key, focused ?? last, books.length);
    if (k === null) return;
    e.preventDefault();
    buttons.current[k]?.focus();
  };

  const rove = focused ?? last;
  const chapters = books.filter((b) => b.kind === "chapter");
  const extras = books.filter((b) => b.kind !== "chapter");

  const spine = (b: ShelfBook) => {
    const k = books.indexOf(b);
    const sbr = b.kind === "sbr";
    const btn = (
      <button
        key={b.id}
        ref={(el) => {
          buttons.current[k] = el;
        }}
        type="button"
        className={`spine spine--${b.kind}`}
        data-book={b.id}
        data-colour={b.colour}
        style={{ "--w": b.size.w, "--h": b.size.h } as CSSProperties}
        tabIndex={k === rove ? 0 : -1}
        aria-label={b.label}
        aria-haspopup={sbr ? undefined : "dialog"}
        aria-describedby={sbr ? "sbr-note" : undefined}
        {...(sbr ? {} : { commandfor: bookDialogId(b.id), command: "show-modal" })}
        onFocus={() => {
          setFocused(k);
          setLast(k);
        }}
        onClick={(e) => {
          setLast(k);
          if (sbr) {
            setSaid((v) => !v);
            setHushed(false);
            return;
          }
          e.preventDefault();
          ctl.current?.open(b.id);
        }}
      >
        <span className="spine__body" aria-hidden="true">
          <span className="spine__title">{b.spine}</span>
          {b.n !== undefined && <span className="spine__n">{String(b.n).padStart(2, "0")}</span>}
          {sbr && <SbrMarks />}
        </span>
        {b.kind === "reading" && <span className="spine__ribbon" aria-hidden="true" />}
      </button>
    );
    if (!sbr) return btn;
    return (
      <span
        key={b.id}
        ref={sbrSlot}
        className="spine-slot"
        data-said={said || undefined}
        data-hushed={hushed || undefined}
        onPointerLeave={() => setHushed(false)}
        onBlur={() => setHushed(false)}
      >
        {btn}
        <span id="sbr-note" className="spine__note" aria-hidden="true">
          Favourite read. Still thinking about the ending.
          <svg className="spine__note-arrow" viewBox="0 0 60 48" focusable="false">
            <path d="M6 4c18 2 34 10 40 30" />
            <path d="M38 28l8 8 6-10" />
          </svg>
        </span>
      </span>
    );
  };

  return (
    <div ref={root} className="shelf">
      <div className="shelf__case">
        <div
          role="toolbar"
          aria-label="Bookshelf"
          className="shelf__books"
          onKeyDown={onKeyDown}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(null);
          }}
        >
          <div className="shelf__row">{chapters.map(spine)}</div>
          <div className="shelf__row shelf__row--2">
            {extras.map(spine)}
            <ShelfDecor />
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Steel Ball Run spine ornaments (§5.10): our own horseshoe and a steel ball with one spiral. */
function SbrMarks() {
  return (
    <>
      <svg className="spine__mark spine__mark--top" viewBox="0 0 16 16" focusable="false">
        <path d="M4 13V8a4 4 0 0 1 8 0v5" />
        <path d="M3 13h2.5M10.5 13H13" />
      </svg>
      <svg className="spine__mark spine__mark--foot" viewBox="0 0 16 16" focusable="false">
        <circle cx="8" cy="8" r="5.5" />
        <path d="M8 8c1.4 0 1.6 2-0.2 2.1-2.2.1-2.6-3.1-.1-3.6 3-.6 4 3.4 1.6 4.9" />
      </svg>
    </>
  );
}

/** The end of the row: a knight bookend on two books lying flat (drawn, decorative). */
function ShelfDecor() {
  return (
    <svg className="shelf__decor" viewBox="0 0 96 120" aria-hidden="true" focusable="false">
      {/* two books lying flat */}
      <path d="M4 92h84a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3v-9a3 3 0 0 1 3-3z" fill="#2F4A47" />
      <path d="M8 107h80a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3z" fill="#4A2E2A" />
      <path d="M10 98h70M12 112h72" stroke="#C9803A" strokeOpacity=".7" strokeWidth="1.5" />
      {/* knight bookend */}
      <path
        d="M30 90c-2-14 2-22 10-30-6 0-10-3-9-8 2-6 10-12 14-22 1-4 4-6 6-4 2-3 6-3 7 0 10 6 15 18 14 34-1 10-4 20-6 30z"
        fill="#C9803A"
      />
      <path d="M50 36a2.2 2.2 0 1 0 0.1 0" fill="#1E1813" />
      <path d="M64 40c4 8 5 20 2 34" stroke="#F6C566" strokeOpacity=".8" strokeWidth="2" fill="none" />
      <path d="M24 90h52v-6H24z" fill="#6B4A33" />
      <g fill="none" stroke="#1E1813" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
        <path d="M4 92h84a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3v-9a3 3 0 0 1 3-3z" />
        <path d="M8 107h80a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3z" />
        <path d="M30 90c-2-14 2-22 10-30-6 0-10-3-9-8 2-6 10-12 14-22 1-4 4-6 6-4 2-3 6-3 7 0 10 6 15 18 14 34-1 10-4 20-6 30z" />
        <path d="M24 90h52v-6H24z" />
      </g>
    </svg>
  );
}
