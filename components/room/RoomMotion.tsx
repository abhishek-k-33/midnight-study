"use client";

import { useEffect, useRef } from "react";
import { scrollsPage } from "@/components/chrome/HashLink";
import { useMotion } from "@/components/motion/MotionProvider";
import { REDUCED_QUERY, resolveMode, WIDE_QUERY, type MotionMode } from "@/lib/motion/modes";
import {
  catBox,
  catShown,
  catWindows,
  HERO_CAT_BOX,
  PLACES,
  visibleBox,
  type Box,
  type CatPlaceId,
  type CatWindow,
} from "@/lib/room/cats";
import { headerClearance } from "@/lib/room/clearance";
import { pageEnd } from "@/lib/room/page-ends";
import { SHOW_SCENE_EVENT } from "@/lib/room/shelf";
import { holdExit, scanAt, SCREEN_OUT, stepAt, stepScrollY } from "@/lib/room/steps";
import {
  broughtThere,
  followStep,
  HURRY_MS,
  isTrip,
  JUMP_MS,
  MAX_FRAME_MS,
  textIn,
  TEXT_BACK_MS,
  TRIP_EVENT,
  tripMs,
  tripsHeld,
  type TripRequest,
} from "@/lib/room/trip";
import {
  arcDip,
  buildLegs,
  clamp01,
  CORK_SEAT,
  HEADER_PX,
  inView,
  lerp,
  mixCamera,
  SCENES,
  sceneUnit,
  SCREEN_SEAT,
  SHELF_SEAT,
  settle,
  sheetSeat,
  smooth,
  TABLE_SEAT,
  toTransform,
  unitPx,
  viewAt,
  viewDistance,
  type Free,
  type Leg,
  type Seat,
  type SceneId,
  type View,
} from "@/lib/room/world";

/**
 * Scroll brain for the whole room (DESIGN.md §8.3). Still no animation library:
 * one smoothed scroll value drives a transform and a few CSS variables, and
 * CSS does the drawing (app/styles/room.css).
 *
 * Reads the mode from MotionProvider:
 *  camera  — the world transform (camera legs from lib/room/world.ts, framed
 *            beside each scene's measured panel), the hero vars, the panel
 *            fades, the statement fill, Mero's pose; keyboard focus moves the camera.
 *  stack   — hero pose + small parallax and the statement fill, from element positions.
 *  reduced — nothing moves: Mero sits, the statement is shown filled (§8.7).
 *
 * Variables are written only when they change (put). On `.room`:
 *   --cam                    (hero; same meaning as in M1, like --p and --mx/--my below)
 *   --copy-out, --after      hero headline out, then the end line in (never both at once)
 *   --away                   hero notes bow out as the camera leaves
 *   data-pose      sleeping | stretch | hello | sit  (hello is a one-time greeting:
 *                  once the visitor has left the hero she sits, §7)
 *   data-offscreen Mero out of shot → her loops pause (§10.2)
 *   is-moving      will-change only while the camera travels
 *   data-trip      the camera is on a trip: the room takes no clicks (room.css)
 * On .hero__scene: --p (stack: its parallax); on .hero__tokens: --mx, --my (camera).
 * On each scene: --out (0 → 1) fades its panel as the camera leaves for the next one;
 *   --in (0 → 1) fades its text-side scrim in as it arrives.
 * Trips (camera mode, lib/room/trip.ts): a jump to a far scene (header, logo,
 *   Home / End, keyboard focus) moves the camera by
 *   time, straight there. The page scroll jumps once, 180ms in, when the old text
 *   is gone. Until the end every scene but the target keeps the scroll value it
 *   was last drawn at (`shown`), so what stands in the room leaves with the room.
 *   --trip-text (its texts' extra opacity) and --trip-rise on each scene.
 * Seated elements (camera mode): HTML that stands on a spot in the world.
 *   The board stands on the side table (the scoresheet lies beside it, seated
 *   on the board's spot); the How I work stage (its screen and
 *   the sticky notes) sits on the desk monitor's screen; the spines stand on
 *   the shelf; the flashcards lie on the cork board. While the camera
 *   travels to and away from them, a transform keeps them on that spot (they
 *   move and scale with the world instead of floating over it). The board also
 *   tilts up from lying back 50° to facing the visitor as the camera arrives
 *   (§8.3); --lit on it: the lamp's light on the squares (0 → 1 with the arrival).
 * How I work (camera mode, §5.14): on its hold, data-step (0–4) from the scroll
 *   through the pinned track, --scan (the Design & Code scan line, 0 → 1) and
 *   data-live (the camera has arrived: the notes go up). StepTabs reads data-step.
 * On `.room`, every mode: data-ready = the room is placed (the camera has written its
 *   first transform); the way in from "/" waits for it (components/chrome/passage.ts).
 * On <html>: data-mero = asleep | awake (header avatar eyes, §5.1).
 * Mero in her places (design/m9/SPEC.md, DESIGN.md §8.4; SceneCat):
 *   camera  each place-cat is pinned on her world spot (a transform from her
 *           world box and the view, like the seated elements) and one cat is
 *           shown at a time: the hand-off table (lib/room/cats.ts catWindows)
 *           swaps cats while they are out of shot. data-pinned, data-live,
 *           data-ready (60ms after data-live: her button takes clicks) and
 *           --cat-k (the world zoom) on each cat; data-hero-cat="off" on .room
 *           hides the hero cat (she is How I work's cat, at the keyboard).
 *   stack   data-live on a cat while she is on screen (her blink runs).
 * Mero is she/her.
 */

/** Mero's spot in the world (the frame point 944, 724 + frame offset). */
const MERO_WORLD = { x: 1664, y: 1094 } as const;

/** A place-cat's fade in and out in camera mode (cat.css: opacity 200ms). */
const CAT_FADE_MS = 200;
/** How long a hidden cat stays pinned: her fade plus a margin (the fade starts a frame late). */
const CAT_UNPIN_MS = CAT_FADE_MS + 100;

/**
 * When a place-cat's button starts taking clicks, after she starts to fade in
 * (cat.css: opacity 200ms ease). At 60ms she is about a third of the way up:
 * never clickable while still near invisible, always once she is plainly there.
 */
const CAT_READY_MS = 60;

/**
 * Where the visitor was when the mode last changed (a resize across 1024px,
 * reduced motion switched on/off): the page height differs per mode, so the
 * new mode scrolls back to the same scene and progress through it.
 */
let place: { mode: MotionMode; scene: number; f: number; step?: number; at: number } | null = null;

/** A running trip (see the header). */
interface Trip {
  /** the scene it goes to, and the page scroll it lands on */
  i: number;
  y: number;
  /** the page scroll it started from: any change before the jump is the visitor's */
  y0: number;
  /** its own clock; the camera moves from ms = start to ms = total */
  ms: number;
  start: number;
  total: number;
  /** > 1 once the visitor has taken over: end soon */
  rate: number;
  jumped: boolean;
  /** cancelled before the jump: the camera and the text go back to where the scroll is */
  back: boolean;
  /** a header jump: the focus moves to the scene with the page (HashLink) */
  focus: boolean;
  from: View;
  /** each scene's --trip-text when it started */
  text: number[];
}

export function RoomMotion() {
  const ref = useRef<HTMLSpanElement>(null);
  const { mode, lenis } = useMotion();

  useEffect(() => {
    const room = ref.current?.closest<HTMLElement>(".room");
    if (!room) return;
    const root = document.documentElement;
    const world = room.querySelector<HTMLElement>(".room__world");
    const heroScene = room.querySelector<HTMLElement>(".hero__scene");
    const cat = room.querySelector<HTMLElement>(".mero");
    const words = [...room.querySelectorAll<HTMLElement>("[data-statement] [data-i]")];
    const statement = room.querySelector<HTMLElement>("[data-statement]");
    const sections = SCENES.map((s) => room.querySelector<HTMLElement>(`[data-scene="${s.id}"]`));
    const tokens = room.querySelector<HTMLElement>(".hero__tokens");
    // what was last written, per run of this effect (its cleanup removes them all)
    const wrote = new Map<HTMLElement, Map<string, string>>();
    const put = (el: HTMLElement | null, name: string, value: string) => {
      if (!el) return;
      let vars = wrote.get(el);
      if (!vars) wrote.set(el, (vars = new Map()));
      if (vars.get(name) === value) return;
      vars.set(name, value);
      el.style.setProperty(name, value);
    };
    const panels = sections.map((s) => s?.querySelector<HTMLElement>(".scene__panel, .paper-sheet") ?? null);

    /**
     * HTML seated on a world spot (see the header). `frame`: the part whose
     * bottom-centre sits on `world`; `hold`: its sticky parent.
     */
    interface Seated {
      i: number;
      el: HTMLElement;
      frame: HTMLElement;
      hold: HTMLElement;
      world: Seat;
      tilt: boolean;
      /** not text: a trip fades it by hand (the others follow --trip-text) */
      fade: boolean;
      /** its opacity and how far it faces the visitor (tilt), now and when the trip started */
      vis: number;
      face: number;
      vis0: number;
      face0: number;
      /** bottom-centre of `frame` while held (px, viewport) */
      seat?: Seat;
      geo: { stuck: number; off: number; h: number; secTop: number; secH: number };
    }
    const seated: Seated[] = [];
    const seatOn = (
      id: SceneId,
      el: Element | null | undefined,
      frame: string | HTMLElement | null | undefined,
      hold: string,
      world: Seat,
      tilt: boolean,
      fade = false,
    ) => {
      const i = SCENES.findIndex((s) => s.id === id);
      const f = typeof frame === "string" ? el?.querySelector<HTMLElement>(frame) : frame;
      const h = el?.closest<HTMLElement>(hold);
      if (el instanceof HTMLElement && f && h)
        seated.push({
          i,
          el,
          frame: f,
          hold: h,
          world,
          tilt,
          fade,
          vis: 1,
          face: 1,
          vis0: 1,
          face0: 1,
          geo: { stuck: 0, off: 0, h: 0, secTop: 0, secH: 0 },
        });
    };
    const sceneEl = (id: SceneId) => sections[SCENES.findIndex((s) => s.id === id)];
    seatOn(
      "work",
      sceneEl("work")?.querySelector(".work__board"),
      ".cboard__frame",
      ".scene__hold",
      TABLE_SEAT,
      true,
      true,
    );
    // About: the row of book spines stands on the drawn shelf's top board
    seatOn(
      "about",
      sceneEl("about")?.querySelector(".shelf"),
      ".shelf__books",
      ".scene__hold",
      SHELF_SEAT,
      false,
      true,
    );
    // Skills: the board of flashcards lies on the drawn cork
    seatOn(
      "skills",
      sceneEl("skills")?.querySelector(".cork"),
      ".cork__board",
      ".scene__hold",
      CORK_SEAT,
      false,
      true,
    );
    // How I work: the pinned hold inside its track, the stage seated on the monitor
    const hiwI = SCENES.findIndex((s) => s.id === "how-i-work");
    const workI = SCENES.findIndex((s) => s.id === "work");
    const workSheet = sections[workI]?.querySelector<HTMLElement>(".work__sheet") ?? null;
    // Projects: the scoresheet lies on the same table, beside the board. It is
    // seated on the board's frame (same pivot and spot, so the same transform
    // but the tilt): it moves rigidly with the room. Held in the sticky hold
    // instead, it slid with the page scroll while the camera (smoothed, behind
    // the scroll) still carried the board, e.g. on a header jump past Projects.
    // After the board in `seated`: its measure needs the board untransformed.
    seatOn(
      "work",
      workSheet,
      sceneEl("work")?.querySelector<HTMLElement>(".work__board .cboard__frame"),
      ".scene__hold",
      TABLE_SEAT,
      false,
    );
    const hiwHold = sections[hiwI]?.querySelector<HTMLElement>(".hiw") ?? null;
    const hiwTrack = hiwHold?.parentElement ?? null;
    seatOn("how-i-work", hiwHold?.querySelector(".hiw-stage--live"), ".scr", ".hiw", SCREEN_SEAT, false);
    let hiwTrackAt = { top: 0, span: 1 };

    /**
     * Place-cats pinned in the world (camera). `geo`: where the element her box
     * is positioned in (her scene's sticky hold, or a plain section) is on the
     * page, measured.
     */
    interface Pinned {
      i: number;
      el: HTMLElement;
      box: HTMLElement;
      place: CatPlaceId;
      /** her box in the world (catBox) */
      world: Box;
      geo: { sticky: boolean; stuck: number; off: number; h: number; secTop: number; secH: number; left: number };
      /** timer that lets her button take clicks once her fade-in is under way */
      ready?: number;
      /** after a hide: she stays pinned while she fades out, until this time */
      fadeEnd: number;
      /** timer that puts her box back once the fade-out is over */
      unpin?: number;
      /** the last --cat-k written */
      k: string;
    }
    const pinned: Pinned[] = [];
    room.querySelectorAll<HTMLElement>(".scene-cat--camera, .scene-cat--both").forEach((el) => {
      const place = el.dataset.place as CatPlaceId;
      const def = PLACES[place];
      const box = el.querySelector<HTMLElement>(".scene-cat__box");
      const i = SCENES.findIndex((sc) => sc.id === def?.scene);
      if (def && box && i > 0)
        pinned.push({ i, el, box, place, world: catBox(def), fadeEnd: 0, k: "", geo: { sticky: false, stuck: 0, off: 0, h: 0, secTop: 0, secH: 0, left: 0 } });
    });
    /** the camera hand-off: which cat is on screen when (page px) */
    let windows: CatWindow[] = [];

    let marks: { top: number; h: number }[] = [];
    let hiwMarks: { cards: number; frames: number[] } = { cards: Infinity, frames: [] };
    let markedAt = "";
    /** where the visitor is, once this run has seen it in its own layout
     *  (step: in How I work's steps, the one on screen; the layouts differ so
     *  much per mode that a fraction of the section would land on another) */
    let last: { scene: number; f: number; step?: number } | null = null;
    let resizedAt = 0;
    const size = () => `${window.innerWidth}x${window.innerHeight}`;
    // Is this effect's mode still the page's mode? The viewport (and the CSS
    // layout) can change before React re-renders with the new mode, and this
    // effect can re-run in that gap (e.g. when Lenis is torn down).
    const mqReduced = window.matchMedia(REDUCED_QUERY);
    const mqWide = window.matchMedia(WIDE_QUERY);
    const live = () => resolveMode(mqReduced.matches, mqWide.matches) === mode;
    const mark = () => {
      const y = window.scrollY;
      markedAt = size();
      marks = sections.map((s) =>
        s ? { top: s.getBoundingClientRect().top + y, h: s.offsetHeight } : { top: 0, h: 1 },
      );
      // How I work: where its cards and (stack) its frames start, page px
      const sec = sections[hiwI];
      const cards = sec?.querySelector(".hiw-cards");
      hiwMarks = {
        cards: cards ? cards.getBoundingClientRect().top + y : Infinity,
        frames: sec
          ? [...sec.querySelectorAll(".hiw-frame")].map((f) => f.getBoundingClientRect().top + y)
          : [],
      };
    };
    /** the scene on screen: the last one whose top has passed 40% of the view */
    const sceneAt = (y: number) => {
      let scene = 0;
      marks.forEach((m, i) => {
        if (m.top <= y + 0.4 * window.innerHeight) scene = i;
      });
      return scene;
    };
    const track = (y: number) => {
      // The viewport may already have changed (and with it the layout, maybe the
      // mode) before our resize handler ran, and the browser clamps the scroll:
      // only track with marks of the current size, and not right after a resize.
      if (!marks.length || markedAt !== size() || performance.now() - resizedAt < 400 || !live()) return;
      const vh = window.innerHeight;
      const scene = sceneAt(y);
      const m = marks[scene];
      // progress through its hold (0 for a section shorter than the screen)
      last = {
        scene,
        f: m.h > vh ? clamp01((y - m.top) / (m.h - vh)) : 0,
        step: scene === hiwI ? hiwStepNow(y) : undefined,
      };
    };
    /** How I work: the step on screen at scroll y (undefined once the cards are
     *  up); from the cached marks, no layout reads per frame */
    const hiwStepNow = (y: number) => {
      const vh = window.innerHeight;
      if (!hiwHold || hiwMarks.cards - y < 0.5 * vh) return undefined;
      if (mode !== "stack") return Number(hiwHold.dataset.step) || 0;
      let k = 0;
      hiwMarks.frames.forEach((top, i) => {
        if (top - y <= 0.4 * vh) k = i;
      });
      return k;
    };
    /** the step to carry into the next mode: a tab can change it without a scroll */
    const keptStep = () =>
      last?.step !== undefined && mode !== "stack" && hiwHold
        ? Number(hiwHold.dataset.step) || 0
        : last?.step;
    /** How I work: the scroll spot that shows step k in this mode's layout */
    const hiwStepY = (k: number) => {
      const sec = sections[hiwI]!;
      const Y = window.scrollY;
      if (mode === "camera" && hiwTrack) {
        const top = hiwTrack.getBoundingClientRect().top + Y;
        return stepScrollY(k, top, hiwTrack.offsetHeight - window.innerHeight);
      }
      if (mode === "stack") {
        const fr = sec.querySelectorAll(".hiw-frame")[k];
        if (fr) return fr.getBoundingClientRect().top + Y - HEADER_PX - 16;
      }
      // reduced: the section top (head, tabs and the frame below them)
      return sec.getBoundingClientRect().top + Y - headerClearance(sec);
    };
    const restore = () => {
      if (!place || place.mode === mode || performance.now() - place.at > 1500 || !live()) return;
      const el = sections[place.scene];
      if (el && place.scene === hiwI && place.step !== undefined && hiwHold) {
        // keep the step itself (Q2): the hold carries it into reduced; camera
        // scrolls to its spot in the track; stack to its frame
        hiwHold.dataset.step = String(place.step);
        window.scrollTo({ top: hiwStepY(place.step), behavior: "instant" });
      } else if (el) {
        const top = el.getBoundingClientRect().top + window.scrollY;
        const margin = headerClearance(el);
        const hold = Math.max(0, el.offsetHeight - window.innerHeight);
        window.scrollTo({ top: top - margin + place.f * hold, behavior: "instant" });
      }
      place = null;
    };

    const setPose = (pose: string, squash = true) => {
      if (room.dataset.pose === pose) return;
      room.dataset.pose = pose;
      root.dataset.mero = pose === "sleeping" ? "asleep" : "awake";
      // Pose swap squash-and-stretch (§8.4): 250ms spring, transform only.
      if (squash)
        cat?.animate([{ transform: "scale(1.06, 0.92)" }, { transform: "none" }], {
          duration: 250,
          easing: "cubic-bezier(0.3, 1.5, 0.5, 1)",
        });
    };

    let filled = -1;
    const fill = (f: number) => {
      const n = Math.round(clamp01(f) * words.length);
      if (n === filled) return;
      filled = n;
      words.forEach((w, i) => w.classList.toggle("is-on", i < n));
    };

    if (mode === "reduced") {
      setPose("sit", false);
      statement?.removeAttribute("data-scrub");
      fill(1);
      restore();
      mark();
      track(window.scrollY);
      room.setAttribute("data-ready", "");
      const onStill = () => track(window.scrollY);
      // Re-measure once a resize (or a layout change such as fonts loading) has
      // settled, so tracking and the remembered step do not freeze on old marks.
      let remark = 0;
      const onStillResize = () => {
        resizedAt = performance.now();
        clearTimeout(remark);
        remark = window.setTimeout(() => {
          mark();
          track(window.scrollY);
        }, 450);
      };
      let observed = false;
      const ro = new ResizeObserver(() => {
        if (observed) onStillResize();
        observed = true; // the first callback is the initial size, already marked
      });
      ro.observe(room);
      window.addEventListener("scroll", onStill, { passive: true });
      window.addEventListener("resize", onStillResize);
      return () => {
        if (last) place = { mode, ...last, step: keptStep(), at: performance.now() };
        clearTimeout(remark);
        ro.disconnect();
        window.removeEventListener("scroll", onStill);
        window.removeEventListener("resize", onStillResize);
        room.removeAttribute("data-ready");
        delete room.dataset.pose;
        delete root.dataset.mero;
      };
    }

    room.dataset.pose = "sleeping";
    root.dataset.mero = "asleep";
    statement?.setAttribute("data-scrub", "");
    filled = -1;

    const camera = mode === "camera";
    let vw = window.innerWidth;
    let vh = window.innerHeight;
    let tops: number[] = [];
    let heroLen = 1;
    let legs: Leg[] = [];
    let target = window.scrollY;
    let cur = target;
    let raf = 0;
    /** the last frame's time, 0 = a new burst (the follow is by time) */
    let frameAt = 0;
    let trip: Trip | null = null;
    /** the view on screen */
    let view: View = { tx: 0, ty: 0, S: 1 };
    /** per scene: the scroll value it is drawn at, and its --trip-text */
    const shown = SCENES.map(() => cur);
    const text = SCENES.map(() => 1);
    /** the scroll value that decides the cats: half-way through a trip it becomes the new one */
    let catY = cur;
    let woke = window.scrollY > 4;
    /** she has said hello and the visitor has moved on: from now on she sits */
    let greeted = false;
    let movingTimer: number | undefined;

    const measure = () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
      const y = window.scrollY;
      tops = sections.map((s) => (s ? s.getBoundingClientRect().top + y : 0));
      heroLen = sections[0]?.offsetHeight ?? vh;
      mark();
      if (hiwTrack)
        hiwTrackAt = { top: hiwTrack.getBoundingClientRect().top + y, span: hiwTrack.offsetHeight - vh };
      if (camera) {
        // the real panel edges (they do not move horizontally while held)
        const frees: (Free | undefined)[] = panels.map((p, i) => {
          if (!p || i === 0) return undefined;
          const r = p.getBoundingClientRect();
          return SCENES[i].side === "left"
            ? { l: r.right, r: vw, t: HEADER_PX, b: vh }
            : { l: 0, r: r.left, t: HEADER_PX, b: vh };
        });
        // each seated element's spot while held, measured without its transform
        for (const s of seated) {
          if (!frees[s.i]) continue;
          s.el.style.transform = "";
          // measured in the hold's own place, not where it is stuck right now
          // (a resize while the scene is up would store the stuck offset)
          s.hold.style.position = "relative";
          const f = s.frame.getBoundingClientRect();
          const b = s.el.getBoundingClientRect();
          const h = s.hold.getBoundingClientRect();
          // the hold sticks inside its parent (the section, or How I work's track)
          const sec = (s.hold.parentElement ?? s.hold).getBoundingClientRect();
          s.hold.style.position = "";
          const stuck = parseFloat(getComputedStyle(s.hold).top) || 0;
          s.geo = { stuck, off: h.top - sec.top, h: h.height, secTop: sec.top + y, secH: sec.height };
          s.seat = { x: f.left + f.width / 2, y: f.bottom - h.top + stuck, w: f.width };
          s.el.style.transformOrigin = `${f.left + f.width / 2 - b.left}px ${f.bottom - b.top}px`;
          frees[s.i] = { ...frees[s.i]!, seat: s.seat };
        }
        legs = buildLegs(tops, heroLen, vw, vh, frees);
        // Projects on wide screens (1920+): the shot cannot put the tabletop
        // under the board's layout spot without showing past the world's right
        // edge, so clampView moves the world (and the seated board) right. The
        // scoresheet moves the same way (else the board slides under it), as
        // far as the screen allows (sheetSeat).
        const ws = seated.find((s) => s.i === workI && s.el !== workSheet);
        const sheet = seated.find((s) => s.el === workSheet);
        if (ws?.seat && sheet && legs[workI]) {
          const v = legs[workI].b;
          const shift = TABLE_SEAT.x * v.S + v.tx - ws.seat.x;
          // measured untransformed (the loop above cleared its transform)
          const space = vw - 16 - sheet.el.getBoundingClientRect().right;
          sheet.world = sheetSeat(shift, space, v.S);
        }
        // where each pinned cat's box is positioned from (its hold or section)
        for (const c of pinned) {
          const cb = c.el.offsetParent instanceof HTMLElement ? c.el.offsetParent : null;
          if (!cb) continue;
          const sticky = getComputedStyle(cb).position === "sticky";
          if (sticky) cb.style.position = "relative";
          const h = cb.getBoundingClientRect();
          const par = (sticky ? (cb.parentElement ?? cb) : cb).getBoundingClientRect();
          if (sticky) cb.style.position = "";
          c.geo = {
            sticky,
            stuck: sticky ? parseFloat(getComputedStyle(cb).top) || 0 : 0,
            off: h.top - par.top,
            h: h.height,
            secTop: par.top + y,
            secH: par.height,
            left: h.left,
          };
        }
        // one cat on screen: a place's own cat where it has one (Projects, About),
        // else the hero cat at the keyboard, as before step 9 (the hero, Statement,
        // How I work, Skills, Contact)
        const heroCat = { key: "hero", box: HERO_CAT_BOX };
        windows = catWindows(
          SCENES.map((sc, i) => {
            const c = pinned.find((q) => q.i === i);
            return c ? { key: c.place, box: visibleBox(PLACES[c.place]) } : heroCat;
          }),
          legs,
          vw,
          vh,
        );
      }
    };

    /** Keep a seated element on its world spot while the camera travels to / from it. */
    const seatAt = (s: Seated, v: View, t: number) => {
      const seat = s.seat;
      const y = shown[s.i];
      if (!seat) return;
      const into = legs[s.i];
      const away = legs[s.i + 1];
      if (y < into.y0 - 1 || (away && y > away.y1 + 1)) {
        // far from its spot (it is off screen or another scene is up): not shown
        // (opacity, not visibility: the board's squares stay in the Tab order,
        // and focus brings the camera here)
        s.el.style.opacity = "0";
        // nor clickable (it is out of sight anyway; this is a safety net)
        s.el.style.pointerEvents = "none";
        // and back in its own place: a transform toward a far spot would make
        // the page scroll sideways (overflow-x is clipped too, room.css)
        s.el.style.transform = "";
        s.vis = s.face = 0;
        return;
      }
      // a trip: what is left behind fades with the end of it (most of it is out of
      // shot by then), what it goes to fades in after the jump
      const staying = !!trip && !trip.back && !(trip.jumped && trip.i === s.i);
      s.vis = !trip
        ? 1
        : trip.back
          ? lerp(s.vis0, 1, clamp01(trip.ms / TEXT_BACK_MS))
          : staying
            ? s.vis0 * (1 - textIn(trip.ms, trip.total))
            : lerp(s.vis0, 1, clamp01((trip.ms - JUMP_MS) / JUMP_MS));
      s.el.style.opacity = s.fade && s.vis < 1 ? s.vis.toFixed(3) : "";
      s.el.style.pointerEvents = "";
      // where the spot is now, and where the element would be without a transform
      const sx = s.world.x * v.S + v.tx;
      const sy = s.world.y * v.S + v.ty;
      const Y = window.scrollY;
      const g = s.geo;
      const holdTop = Math.min(Math.max(g.stuck, g.secTop + g.off - Y), g.secTop + g.secH - Y - g.h);
      const ny = seat.y - g.stuck + holdTop;
      const k = v.S / into.b.S;
      let move = `translate(${(sx - seat.x).toFixed(1)}px, ${(sy - ny).toFixed(1)}px) scale(${k.toFixed(4)})`;
      if (s.tilt) {
        // symmetric ease: the board is still visibly tilted while it comes into view
        const arrive = smooth(clamp01((y - into.y0) / (0.9 * Math.max(1, into.y1 - into.y0))));
        // on a trip it turns to the visitor with the trip's time instead
        s.face = !trip ? arrive : staying ? s.face0 : lerp(s.face0, arrive, smooth(clamp01(t / 0.9)));
        move += ` perspective(1200px) rotateX(${(50 * (1 - s.face)).toFixed(2)}deg)`;
        put(s.el, "--lit", s.face.toFixed(3));
      }
      s.el.style.transform = move;
    };

    /**
     * Keep a place-cat on her world spot, shown only inside her hand-off window.
     * `Y` is window.scrollY (read once per apply).
     */
    const pinAt = (c: Pinned, y: number, v: { S: number; tx: number; ty: number }, Y: number) => {
      const into = legs[c.i];
      const away = legs[c.i + 1];
      const shown =
        !!into && y >= into.y0 - 1 && (!away || y <= away.y1 + 1) && catShown(windows, c.place, y);
      const wasLive = c.el.hasAttribute("data-live");
      // her button takes clicks only once she is coming up (data-ready, cat.css),
      // like a panel that takes no clicks until it is plainly there
      if (shown && !wasLive) {
        window.clearTimeout(c.ready);
        c.ready = window.setTimeout(() => {
          if (c.el.hasAttribute("data-live")) c.el.setAttribute("data-ready", "");
        }, CAT_READY_MS);
      } else if (!shown) {
        window.clearTimeout(c.ready);
        c.el.removeAttribute("data-ready");
      }
      if (wasLive !== shown) c.el.toggleAttribute("data-live", shown);
      if (!shown) {
        // out of her place's legs or handed off: not clickable, and fading out
        // on her world spot (still pinned, so she never flashes at the hold's
        // corner); after the fade her box goes back to her own place (the
        // button stays focusable; focus brings the camera here, where she shows)
        c.el.style.opacity = "0";
        c.el.style.pointerEvents = "none";
        if (wasLive) {
          c.fadeEnd = performance.now() + CAT_UNPIN_MS;
          window.clearTimeout(c.unpin);
          c.unpin = window.setTimeout(() => {
            if (!c.el.hasAttribute("data-live")) c.box.style.transform = "";
          }, CAT_UNPIN_MS + 20);
        }
        if (performance.now() >= c.fadeEnd) {
          c.box.style.transform = "";
          return;
        }
      } else {
        window.clearTimeout(c.unpin);
        c.fadeEnd = 0;
        c.el.style.opacity = "";
        c.el.style.pointerEvents = "";
      }
      const g = c.geo;
      const top = g.sticky
        ? Math.min(Math.max(g.stuck, g.secTop + g.off - Y), g.secTop + g.secH - Y - g.h)
        : g.secTop + g.off - Y;
      const z = v.S / unitPx(vw, vh);
      const wb = c.world;
      c.box.style.transform = `translate(${(wb.x * v.S + v.tx - g.left).toFixed(1)}px, ${(wb.y * v.S + v.ty - top).toFixed(1)}px) scale(${z.toFixed(5)})`;
      const k = z.toFixed(4);
      if (k !== c.k) {
        c.k = k;
        c.el.style.setProperty("--cat-k", k);
      }
    };

    /** How far the How I work hold has scrolled away: its pills, its screen (steps() sets it). */
    let hiwExit = holdExit(0, 1);
    /** How I work: the step, the scan line and the notes, from the scroll through the pinned track. */
    const steps = (y: number, arrived: boolean) => {
      // only in its own layout: right after a mode switch this run can still
      // scroll-handle the new, shorter page (it would write a wrong step)
      if (!hiwHold || !live()) return;
      const f = (y - hiwTrackAt.top) / Math.max(1, hiwTrackAt.span);
      const k = String(stepAt(f));
      if (hiwHold.dataset.step !== k) hiwHold.dataset.step = k;
      put(hiwHold, "--scan", scanAt(f).toFixed(3));
      // the hold unpins and scrolls away: the pills fade at once (they would sweep
      // over the monitor), the screen slower (the camera still rests on it)
      const end = hiwTrackAt.top + hiwTrackAt.span;
      hiwExit = holdExit(y - end, vh);
      put(hiwHold, "--exit", hiwExit.pills.toFixed(3));
      put(hiwHold, "--screen-exit", hiwExit.screen.toFixed(3));
      // the notes go up as the camera arrives, and come down as the hold leaves
      hiwHold.toggleAttribute(
        "data-live",
        arrived && y >= hiwTrackAt.top - 0.25 * vh && y <= end + SCREEN_OUT * vh,
      );
      // the four cards scroll on after the hold; the camera is already turning
      // to About by then, so they fade as they near the top of the screen
      // (they would lie over the bookshelf's crown), from the cached mark
      const sec = sections[hiwI];
      if (sec && Number.isFinite(hiwMarks.cards)) {
        const c = clamp01((hiwMarks.cards - y + 0.05 * vh) / (0.2 * vh));
        put(sec, "--cards", c.toFixed(3));
        sec.toggleAttribute("data-cards-gone", c < 0.4);
      }
    };

    const pose = (awake: number, wakeAt: number, helloAt: number, left: boolean) => {
      if (!woke || awake < wakeAt) {
        greeted = false;
        return "sleeping";
      }
      if (left) greeted = true;
      if (greeted) return "sit";
      return awake < helloAt ? "stretch" : "hello";
    };

    const apply = (y: number) => {
      if (camera) {
        const tr = trip;
        const t = tr ? clamp01((tr.ms - tr.start) / (tr.total - tr.start)) : 1;
        // on a trip only the target scene follows the scroll, and only after the jump
        SCENES.forEach((_, i) => {
          if (!tr || tr.back || (tr.jumped && i === tr.i)) shown[i] = y;
          text[i] = !tr
            ? 1
            : tr.back
              ? lerp(tr.text[i], 1, clamp01(tr.ms / TEXT_BACK_MS))
              : tr.jumped && i === tr.i
                ? textIn(tr.ms, tr.total)
                : tr.text[i] * (1 - settle(clamp01(tr.ms / JUMP_MS)));
          const rise = tr && !tr.back && tr.jumped && i === tr.i ? 16 * (1 - smooth(text[i])) : 0;
          put(sections[i], "--trip-text", text[i].toFixed(3));
          put(sections[i], "--trip-rise", `${rise.toFixed(1)}px`);
        });
        put(heroScene, "--trip-text", text[0].toFixed(3));
        if (!tr || tr.back || t >= 0.5) catY = y;
        const heroP = (at: number) => clamp01((at - tops[0]) / Math.max(1, heroLen - vh));
        const p = heroP(shown[0]);
        put(room, "--cam", settle(clamp01(p / 0.65)).toFixed(4));
        // the headline leaves before the end line arrives (no overlap)
        const copyOut = clamp01((p - 0.42) / 0.14);
        put(room, "--copy-out", copyOut.toFixed(4));
        // the headline and its button take no clicks once mostly faded (room.css)
        room.toggleAttribute("data-copy-gone", copyOut > 0.6);
        put(room, "--after", clamp01((p - 0.6) / 0.16).toFixed(4));
        // hero notes bow out as the camera leaves the hero
        put(room, "--away", clamp01((shown[0] - legs[1].y0) / (0.4 * vh)).toFixed(4));
        // (before the jump the trip aims at where the scroll will be)
        const to = viewAt(tr && !tr.back && !tr.jumped ? tr.y : y, legs, vw, vh);
        const v = tr ? mixCamera(tr.from, to, smooth(t), vw, vh, arcDip(tr.from, to, vw, vh)) : to;
        view = v;
        if (world) world.style.transform = toTransform(v, vw, vh);
        for (const s of seated) seatAt(s, v, t);
        const Y = window.scrollY;
        for (const c of pinned) pinAt(c, catY, v, Y);
        // the hero cat steps aside only while a place-cat is up (the windows keep
        // the two apart: outside her own window the hero is out of shot anyway)
        const heroOff = pinned.some((c) => c.el.hasAttribute("data-live"));
        if (heroOff !== (room.dataset.heroCat === "off")) {
          if (heroOff) room.dataset.heroCat = "off";
          else room.removeAttribute("data-hero-cat");
        }
        // (a trip: the notes go up near its end)
        steps(shown[hiwI], !tr || tr.back || tr.i !== hiwI || !tr.jumped || t >= 0.75);
        const off = !inView(v, MERO_WORLD.x, MERO_WORLD.y, vw, vh, 160);
        if (off !== room.hasAttribute("data-offscreen")) {
          room.toggleAttribute("data-offscreen", off);
          // the tokens catch up with the mouse while still out of shot
          if (!off) placeTokens();
        }
        // Hand-offs: each held panel fades within the first quarter screen of the
        // camera's move away from it, and the next one (with its text-side scrim)
        // comes up from 45% to 85% of the way there, so two scenes' text never
        // stand over the art at once and the new one is readable before the stop.
        for (let i = 1; i < legs.length; i++) {
          const leg = legs[i];
          const next = legs[i + 1];
          const at = shown[i];
          const out = next ? clamp01((at - next.y0) / (0.25 * vh)) : 0;
          // (Skills: later, 65% to 95%. Its panel is on the bookshelf's side and would
          // come up over the shelf and Mero, who are still in the shot)
          const [from, span] = SCENES[i].id === "skills" ? [0.65, 0.3] : [0.45, 0.4];
          const fin =
            i < 2 ? 1 : clamp01(((at - leg.y0) / Math.max(1, leg.y1 - leg.y0) - from) / span);
          const sec = sections[i];
          if (!sec) continue;
          put(sec, "--out", out.toFixed(3));
          if (i >= 2) put(sec, "--in", fin.toFixed(3));
          // a panel takes clicks only while it is mostly visible (room.css): the
          // same product as its opacity in CSS
          sec.toggleAttribute("data-faded", fin * (1 - out) * text[i] < 0.4);
          // the Skills cards fade in faster (skills.css: 2.5 × --in): their own mark
          if (SCENES[i].id === "skills") sec.toggleAttribute("data-board-empty", fin * 2.5 < 0.4);
          // the pills and the monitor screen fade by max(their exit, --out × 4)
          // (how.css): no clicks once that leaves them under 40% opacity
          if (hiwHold && sec.contains(hiwHold)) {
            hiwHold.toggleAttribute("data-gone", Math.max(hiwExit.pills, out * 4) > 0.6);
            hiwHold.toggleAttribute("data-screen-gone", Math.max(hiwExit.screen, out * 4) > 0.6);
          }
        }
        // (a trip away from the hero lets her sleep until she is out of shot: she would
        // skip the waking poses, and vanish while the lazy sit pose is still loading)
        if (!tr || tr.back || tr.i === 0 || off)
          setPose(pose(heroP(catY), 0.04, 0.2, catY > legs[1].y0 + 0.3 * vh));
        // statement: fills from just before its paper is held, done 0.45vh into the hold (§5.16)
        fill((shown[1] - (tops[1] - 0.35 * vh)) / (0.8 * vh));
      } else {
        // Stack: wake as the desk line (≈80% down the vignette) rises from the
        // bottom of the screen to 55% (M1); light parallax on the vignette.
        let p = 0;
        let left = false;
        if (heroScene) {
          const r = heroScene.getBoundingClientRect();
          p = clamp01((vh - (r.top + r.height * 0.8)) / (vh * 0.45));
          left = r.bottom < 0;
        }
        put(heroScene, "--p", p.toFixed(4));
        setPose(pose(p, 0.3, 0.7, left));
        if (statement) {
          const r = statement.getBoundingClientRect();
          fill((0.85 * vh - r.top) / (0.4 * vh + r.height));
        }
      }
    };

    const moving = () => {
      window.clearTimeout(movingTimer);
      movingTimer = undefined;
      room.classList.add("is-moving");
    };

    /* ---------- trips ---------- */
    const setOff = (i: number, y: number, how: "go" | "back" | "moved", focus = false) => {
      const go = how === "go";
      trip = {
        i,
        y,
        y0: window.scrollY,
        ms: how === "moved" ? JUMP_MS : 0,
        start: how === "moved" ? JUMP_MS : 0,
        total: go
          ? tripMs(viewDistance(view, viewAt(y, legs, vw, vh), vw, vh))
          : how === "moved"
            ? JUMP_MS + HURRY_MS
            : HURRY_MS,
        rate: 1,
        jumped: how === "moved",
        back: how === "back",
        focus,
        from: view,
        text: [...text],
      };
      for (const s of seated) {
        s.vis0 = s.vis;
        s.face0 = s.face;
      }
      room.setAttribute("data-trip", "");
      if (!raf) {
        frameAt = 0;
        raf = requestAnimationFrame(tick);
      }
    };
    /** Go to scene i, landing on scroll y; false = a short way, or no Lenis yet: glide. */
    const startTrip = (i: number, y: number, focus = false) => {
      if (!camera || !lenis || i < 0 || tripsHeld()) return false;
      // already on the way there (Tab right after a header jump, the same link twice)
      if (trip && !trip.back && trip.i === i && (!trip.jumped || Math.abs(trip.y - y) <= 2)) {
        trip.focus ||= focus;
        if (trip.jumped) takeFocus();
        else {
          trip.y = y;
          landIfThere(trip.y0);
        }
        return true;
      }
      // from what is on screen, not the page scroll: the browser may have moved
      // that already, to the element that has just got the focus
      if (!trip && !isTrip(sceneAt(cur), i, y - cur, sceneUnit(vw, vh))) return false;
      const from = cur;
      // hold the page still until the jump (a wheel glide may still be running)
      lenis.reset();
      setOff(i, y, "go", focus);
      landIfThere(from);
      return true;
    };
    const takeFocus = () => {
      if (!trip?.focus) return;
      trip.focus = false;
      const sec = sections[trip.i];
      // (not away from something in the scene the visitor has tabbed to already)
      if (sec && !sec.contains(document.activeElement)) sec.focus({ preventScroll: true });
    };
    /** The browser has scrolled to the focused element by itself: that was the jump. */
    const landIfThere = (from: number) => {
      if (!trip || !broughtThere(from, window.scrollY, settledRange(trip.i), vh)) return false;
      const [a, b] = settledRange(trip.i);
      // where it put the page is fine if the camera rests there (a field far down
      // Contact); How I work keeps the spot of the focused step
      if (trip.i !== hiwI && window.scrollY >= a && window.scrollY <= b) trip.y = window.scrollY;
      jump();
      return true;
    };
    /** The one scroll jump. No follow after it: that would replay the room. */
    const jump = () => {
      if (!trip || trip.back || trip.jumped) return;
      trip.jumped = true;
      // (in step with the page first: Lenis skips a jump to where it thinks it is)
      lenis?.reset();
      lenis?.scrollTo(trip.y, { immediate: true, force: true });
      target = cur = trip.y = window.scrollY;
      takeFocus();
    };
    /** Ends it (the next apply() draws the room from the scroll again). */
    const endTrip = () => {
      trip = null;
      room.removeAttribute("data-trip");
    };
    /** Land now: nobody is watching (a hidden tab), or the thing in focus is about to open. */
    const landTrip = () => {
      if (!trip) return;
      jump();
      endTrip();
      cur = target;
      apply(cur);
      track(target);
    };
    /** The visitor takes over: before the jump go back, after it arrive soon. */
    const interrupt = () => {
      if (!trip || trip.back) return;
      if (!trip.jumped) setOff(trip.i, trip.y, "back");
      else if (trip.rate === 1) trip.rate = Math.max(1, (trip.total - trip.ms) / HURRY_MS);
    };
    /** Before the layout changes under a trip: count the visitor as already there. */
    const settlePlace = () => {
      if (!trip || trip.back) return;
      const m = marks[trip.i];
      const step =
        trip.i === hiwI ? stepAt((trip.y - hiwTrackAt.top) / Math.max(1, hiwTrackAt.span)) : undefined;
      if (step !== undefined && hiwHold) hiwHold.dataset.step = String(step);
      last = { scene: trip.i, f: m.h > vh ? clamp01((trip.y - m.top) / (m.h - vh)) : 0, step };
    };
    const onTrip = (e: Event) => {
      const { id, y, focus = true } = (e as CustomEvent<TripRequest>).detail;
      if (startTrip(SCENES.findIndex((s) => s.id === id), y, focus)) e.preventDefault();
    };
    const endOf = (e: KeyboardEvent) => pageEnd(e, !!document.querySelector("dialog[open]"));
    // Home / End on the page itself, after every widget has had its say (bubble):
    // from far away a trip; else the browser scrolls, as always. The focus stays.
    const onPageEnd = (e: KeyboardEvent) => {
      const to = endOf(e);
      if (!to) return;
      const y = to === "top" ? 0 : document.documentElement.scrollHeight - window.innerHeight;
      if (startTrip(sceneAt(y), y)) e.preventDefault();
    };
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && e.deltaY) interrupt();
    };
    const onKey = (e: KeyboardEvent) => {
      if (!trip) return;
      const on = (e.target as Element | null)?.closest(".room [data-scene]");
      // opening something in the room measures where it stands: be there first
      if ((e.key === "Enter" || e.key === " ") && !e.repeat && on && on !== e.target) landTrip();
      // (Home / End start their own trip from here: onPageEnd)
      else if (scrollsPage(e) && !endOf(e)) interrupt();
    };
    // a click without a pointer (a screen reader) gets past the sheet that takes
    // the clicks (room.css; a click on the sheet itself lands on .room)
    const onClick = (e: MouseEvent) => {
      if (e.target !== room) landTrip();
    };
    // Back / Forward: before the jump stay; after it onScroll sees the leap
    const onPop = () => {
      if (trip && !trip.jumped) interrupt();
    };

    const tick = (now: number) => {
      moving();
      const dt = frameAt ? now - frameAt : 1000 / 60;
      frameAt = now;
      if (trip) {
        trip.ms += Math.min(dt, MAX_FRAME_MS) * trip.rate;
        if (trip.ms >= JUMP_MS) jump();
        if (trip.ms >= trip.total) endTrip();
      }
      // camera mode: a light scrub on top of Lenis (≈ ScrollTrigger scrub 0.5–0.8)
      cur = camera ? followStep(cur, target, dt) : target;
      if (Math.abs(target - cur) < 0.5) cur = target;
      apply(cur);
      track(target);
      if (cur !== target || trip) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
        // Drop will-change once settled so the art re-rasterises sharp at its new scale.
        movingTimer = window.setTimeout(() => room.classList.remove("is-moving"), 160);
      }
    };

    let wasNear = true;
    const onScroll = () => {
      if (window.scrollY > 4) woke = true;
      const was = target;
      target = window.scrollY;
      // stack: past the hero picture and the statement nothing here moves
      // (one last apply on the way out leaves them in their end state)
      if (!camera && !raf) {
        const near = target < marks[1].top + marks[1].h + vh;
        if (!near && !wasNear) {
          cur = target;
          track(target);
          return;
        }
        wasNear = near;
      }
      // (not once the mode is changing: the new, shorter page clamps the scroll, and
      // that is no move of the visitor's; the cleanup keeps the trip's own scene)
      if (trip && !trip.back && live()) {
        if (!trip.jumped) {
          // else the scrollbar, or a glide of the page's own
          if (!landIfThere(trip.y0) && Math.abs(target - trip.y0) > 2) interrupt();
        } else if (Math.abs(target - was) > vh || sceneAt(target) !== trip.i) {
          // off to another scene (Back, the scrollbar): straight there, not through the room
          cur = target;
          setOff(sceneAt(cur), cur, "moved");
        } else if (target !== was) {
          trip.y = target;
          interrupt();
        }
      }
      if (!raf) {
        frameAt = 0;
        raf = requestAnimationFrame(tick);
      }
    };

    let sizedAs = size();
    const onResize = () => {
      resizedAt = performance.now();
      // where the visitor was, in the old layout (track() is paused just after a resize)
      const landing = !!trip && !trip.back;
      settlePlace();
      takeFocus();
      endTrip();
      const keep = landing || sizedAs !== size() ? last : null;
      sizedAs = size();
      measure();
      // a new window size moves every scene's spot (the legs depend on it):
      // stay on the same scene and progress (an open book locks the page; it
      // asks for its scene when it closes, SHOW_SCENE_EVENT)
      if (keep && !document.querySelector("dialog[open]")) {
        const m = marks[keep.scene];
        if (m) window.scrollTo({ top: m.top + keep.f * Math.max(0, m.h - vh), behavior: "instant" });
      }
      target = cur = window.scrollY;
      apply(cur);
    };
    const onShow = (e: Event) => {
      const i = SCENES.findIndex((s) => s.id === (e as CustomEvent<SceneId>).detail);
      if (i < 1) return;
      endTrip();
      measure();
      const to = settledRange(i)[0] + 2;
      // (native, like restore(): Lenis follows a native jump; its own limit can
      // still be the locked page's)
      window.scrollTo({ top: to, behavior: "instant" });
      target = cur = window.scrollY;
      apply(cur);
    };

    let praf = 0;
    let px = 0;
    let py = 0;
    const placeTokens = () => {
      put(tokens, "--mx", px.toFixed(3));
      put(tokens, "--my", py.toFixed(3));
    };
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      px = (e.clientX / window.innerWidth) * 2 - 1;
      py = (e.clientY / window.innerHeight) * 2 - 1;
      if (!praf)
        praf = requestAnimationFrame(() => {
          praf = 0;
          // the tokens are gone with the hero shot
          if (!room.hasAttribute("data-offscreen")) placeTokens();
        });
    };

    /* Keyboard (§8.3): focus entering a scene moves the camera to it. */
    const settledRange = (i: number): [number, number] => {
      if (i === 0) return [tops[0], tops[0] + 0.5 * Math.max(0, heroLen - vh)];
      // the last scene (Contact) scrolls as normal content to the page's end:
      // all of it is settled, so tabbing down its form never pulls back to its top
      if (!legs[i + 1]) return [legs[i].y1 - 2, document.documentElement.scrollHeight - vh + 2];
      return [legs[i].y1 - 2, legs[i + 1].y0 + 2];
    };
    const onFocusIn = (e: FocusEvent) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>("[data-scene]");
      // focus on the section itself is HashLink's (it scrolls there itself);
      // focus inside an open book (a modal dialog) leaves the room where it is
      if (!el || el === e.target || (e.target as Element).closest("dialog")) return;
      const i = SCENES.findIndex((s) => s.id === (el.dataset.scene as SceneId));
      if (i < 0) return;
      const y = window.scrollY;
      // The browser scrolls to what gets the focus, maybe before this event: the
      // page is there already, but the room still shows where the visitor was.
      const moved = Math.abs(y - target) > 2;
      const far = moved && isTrip(sceneAt(cur), i, y - cur, sceneUnit(vw, vh));
      let to: number;
      if (i === hiwI && hiwHold?.contains(e.target as Node)) {
        // the stepper: anywhere in the pinned hold is settled; from outside,
        // go to the focused tab's step, else (the tab panel, e.g. Shift+Tab
        // back from About) the step already shown, so that panel stays up
        if (!far && y >= hiwTrackAt.top - 2 && y <= hiwTrackAt.top + hiwTrackAt.span + 2) return;
        const k = Number((e.target as HTMLElement).dataset.k);
        const shown = Number(hiwHold.dataset.step);
        to = stepScrollY(
          Number.isInteger(k) ? k : Number.isInteger(shown) ? shown : 0,
          hiwTrackAt.top,
          hiwTrackAt.span,
        );
      } else {
        const [a, b] = settledRange(i);
        const there = y >= a && y <= b;
        if (there && !far) return;
        // Mero's pet button (last in the scene): from below, back to the nearest
        // end of the scene's settled range, where she is
        to = there ? y : cur > b && (e.target as Element).classList.contains("scene-cat__pet") ? b - 2 : a + 2;
      }
      // no trip while the camera is still catching up with a jump of the page's
      // own: the board's return from a case study places the page, then focuses
      if ((trip || moved || Math.abs(target - cur) < vh) && startTrip(i, to)) return;
      if (lenis) lenis.scrollTo(to, { duration: 0.7, easing: settle });
      else window.scrollTo({ top: to });
    };

    // Place-cats: pinned by apply() in camera mode (hidden until then, cat.css);
    // in stack, data-live while one is on screen (her blink runs only then).
    let catIo: IntersectionObserver | undefined;
    const stackCats = [...room.querySelectorAll<HTMLElement>(".scene-cat--stack, .scene-cat--both")];
    if (camera) for (const c of pinned) c.el.setAttribute("data-pinned", "");
    else {
      catIo = new IntersectionObserver(
        (entries) => {
          for (const e of entries) e.target.closest(".scene-cat")?.toggleAttribute("data-live", e.isIntersecting);
        },
        { threshold: 0.25 },
      );
      for (const c of stackCats) {
        const b = c.querySelector(".scene-cat__box");
        if (b) catIo.observe(b);
      }
    }
    // no blink in a hidden tab
    const onVisibility = () => {
      room.toggleAttribute("data-tab-hidden", document.hidden);
      // no frames run in a hidden tab: a trip must not wait half-way
      if (document.hidden) landTrip();
    };
    document.addEventListener("visibilitychange", onVisibility);
    onVisibility();

    // Stack: pause Mero's loops when the vignette is off screen (camera mode uses the view).
    let io: IntersectionObserver | undefined;
    if (!camera && heroScene) {
      io = new IntersectionObserver((entries) => {
        const e = entries[entries.length - 1];
        room.toggleAttribute("data-offscreen", !e.isIntersecting);
      });
      io.observe(heroScene);
    }
    const ro = new ResizeObserver(onResize);
    ro.observe(room);
    // the Skills board changes size on its own on short windows (Flashcards
    // sets data-short after its first measure): seat it again when it does
    for (const s of seated) if (s.frame.classList.contains("cork__board")) ro.observe(s.frame);

    measure();
    // a real mode switch (not the first mount, nor the page shown again on
    // Back / Forward, where the browser's restored position must stand)
    const switched = !!place && place.mode !== mode;
    restore();
    track(window.scrollY);
    target = cur = window.scrollY;
    if (cur > 4) woke = true;
    apply(cur);
    room.setAttribute("data-ready", "");
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    if (camera) {
      window.addEventListener("pointermove", onPointer, { passive: true });
      room.addEventListener("focusin", onFocusIn);
      window.addEventListener(SHOW_SCENE_EVENT, onShow);
      window.addEventListener(TRIP_EVENT, onTrip);
      window.addEventListener("wheel", onWheel, { capture: true, passive: true });
      window.addEventListener("touchstart", interrupt, { capture: true, passive: true });
      window.addEventListener("keydown", onKey, true);
      window.addEventListener("keydown", onPageEnd);
      window.addEventListener("popstate", onPop);
      room.addEventListener("click", onClick, true);
      // entering camera mode with focus inside a scene (a mode switch: reduced
      // motion turned off, a resize): the camera settles where the focus is,
      // as if it had just moved there, so it is never left on a faded scene
      const a = document.activeElement;
      if (switched && a instanceof HTMLElement && room.contains(a))
        onFocusIn({ target: a } as unknown as FocusEvent);
    }

    return () => {
      settlePlace();
      // a mode change, not the page being hidden: the focus goes along
      if (!live()) takeFocus();
      endTrip();
      if (last) place = { mode, ...last, step: keptStep(), at: performance.now() };
      cancelAnimationFrame(raf);
      cancelAnimationFrame(praf);
      window.clearTimeout(movingTimer);
      io?.disconnect();
      catIo?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      room.removeAttribute("data-tab-hidden");
      for (const q of pinned) {
        window.clearTimeout(q.ready);
        window.clearTimeout(q.unpin);
        q.k = "";
      }
      for (const c of [...pinned.map((q) => q.el), ...stackCats]) {
        c.removeAttribute("data-pinned");
        c.removeAttribute("data-live");
        c.removeAttribute("data-ready");
        c.style.opacity = "";
        c.style.pointerEvents = "";
        c.style.removeProperty("--cat-k");
        c.querySelector<HTMLElement>(".scene-cat__box")?.style.removeProperty("transform");
      }
      room.removeAttribute("data-hero-cat");
      room.removeAttribute("data-ready");
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointer);
      room.removeEventListener("focusin", onFocusIn);
      window.removeEventListener(SHOW_SCENE_EVENT, onShow);
      window.removeEventListener(TRIP_EVENT, onTrip);
      window.removeEventListener("wheel", onWheel, true);
      window.removeEventListener("touchstart", interrupt, true);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("keydown", onPageEnd);
      window.removeEventListener("popstate", onPop);
      room.removeEventListener("click", onClick, true);
      room.classList.remove("is-moving");
      room.removeAttribute("data-offscreen");
      if (world) world.style.transform = "";
      for (const s of seated) {
        s.el.style.transform = "";
        s.el.style.transformOrigin = "";
        s.el.style.opacity = "";
        s.el.style.pointerEvents = "";
      }
      if (hiwHold) {
        hiwHold.removeAttribute("data-gone");
        hiwHold.removeAttribute("data-screen-gone");
        // left elsewhere (e.g. About): the next mode opens How I work on its
        // first step, not on the Measure the scroll left behind (a kept step
        // is put back by restore())
        if (place?.scene !== hiwI) hiwHold.dataset.step = "0";
        hiwHold.removeAttribute("data-live");
      }
      room.removeAttribute("data-copy-gone");
      for (const [el, vars] of wrote) for (const name of vars.keys()) el.style.removeProperty(name);
      sections.forEach((s) => {
        s?.removeAttribute("data-faded");
        s?.removeAttribute("data-board-empty");
        s?.removeAttribute("data-cards-gone");
      });
      delete root.dataset.mero;
    };
  }, [mode, lenis]);

  return <span ref={ref} hidden />;
}
