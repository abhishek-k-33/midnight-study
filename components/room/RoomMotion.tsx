"use client";

import { useEffect, useRef } from "react";
import { useMotion } from "@/components/motion/MotionProvider";
import { REDUCED_QUERY, resolveMode, WIDE_QUERY, type MotionMode } from "@/lib/motion/modes";
import {
  buildLegs,
  clamp01,
  HEADER_PX,
  inView,
  SCENES,
  sceneUnit,
  settle,
  smooth,
  TABLE_SEAT,
  toTransform,
  viewAt,
  type Free,
  type Leg,
  type SceneId,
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
 * Writes on `.room`:
 *   --p, --cam, --mx, --my   (hero; same meaning as in M1)
 *   --copy-out, --after      hero headline out, then the end line in (never both at once)
 *   --away                   hero notes bow out as the camera leaves
 *   data-pose      sleeping | stretch | hello | sit  (hello is a one-time greeting:
 *                  once the visitor has left the hero she sits, §7)
 *   data-offscreen Mero out of shot → her loops pause (§10.2)
 *   is-moving      will-change only while the camera travels
 * On each scene: --out (0 → 1) fades its panel as the camera leaves for the next one;
 *   --in (0 → 1) fades its text-side scrim in as it arrives.
 * The board (camera mode): stands on the side table. While the camera travels to
 *   and away from it, a transform keeps it on the tabletop (it moves and scales
 *   with the world instead of fading over the desk), and it tilts up from lying
 *   back 50° to facing the visitor as the camera arrives (§8.3). --lit on it:
 *   the lamp's light on the squares (0 → 1 with the arrival).
 * On <html>: data-mero = asleep | awake (header avatar eyes, §5.1).
 * Mero is she/her.
 */

/** Mero's spot in the world (the frame point 944, 724 + frame offset). */
const MERO_WORLD = { x: 1664, y: 1094 } as const;

/**
 * Where the visitor was when the mode last changed (a resize across 1024px,
 * reduced motion switched on/off): the page height differs per mode, so the
 * new mode scrolls back to the same scene and progress through it.
 */
let place: { mode: MotionMode; scene: number; f: number; at: number } | null = null;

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
    const panels = sections.map((s) => s?.querySelector<HTMLElement>(".scene__panel, .paper-sheet") ?? null);

    // where the visitor is, in this mode's layout (for the next mode, see `place`)
    const workI = SCENES.findIndex((s) => s.id === "work");
    const work = sections[workI];
    const board = work?.querySelector<HTMLElement>(".work__board") ?? null;
    const boardFrame = board?.querySelector<HTMLElement>(".cboard__frame") ?? null;
    const hold = work?.querySelector<HTMLElement>(".scene__hold") ?? null;
    /** the board's bottom-centre while held (px, viewport) + the hold geometry */
    let seat: { x: number; y: number; w: number } | undefined;
    let holdGeo = { stuck: 0, off: 0, h: 0, secTop: 0, secH: 0 };

    let marks: { top: number; h: number }[] = [];
    let markedAt = "";
    /** where the visitor is, once this run has seen it in its own layout */
    let last: { scene: number; f: number } | null = null;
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
    };
    const track = (y: number) => {
      // The viewport may already have changed (and with it the layout, maybe the
      // mode) before our resize handler ran, and the browser clamps the scroll:
      // only track with marks of the current size, and not right after a resize.
      if (!marks.length || markedAt !== size() || performance.now() - resizedAt < 400 || !live()) return;
      const vh = window.innerHeight;
      // the scene on screen: the last one whose top has passed 40% of the view
      let scene = 0;
      marks.forEach((m, i) => {
        if (m.top <= y + 0.4 * vh) scene = i;
      });
      const m = marks[scene];
      // progress through its hold (0 for a section shorter than the screen)
      last = { scene, f: m.h > vh ? clamp01((y - m.top) / (m.h - vh)) : 0 };
    };
    const restore = () => {
      if (!place || place.mode === mode || performance.now() - place.at > 1500 || !live()) return;
      const el = sections[place.scene];
      if (el) {
        const top = el.getBoundingClientRect().top + window.scrollY;
        const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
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
      const onStill = () => track(window.scrollY);
      const onStillResize = () => {
        resizedAt = performance.now();
      };
      window.addEventListener("scroll", onStill, { passive: true });
      window.addEventListener("resize", onStillResize);
      return () => {
        if (last) place = { mode, ...last, at: performance.now() };
        window.removeEventListener("scroll", onStill);
        window.removeEventListener("resize", onStillResize);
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
      if (camera) {
        // the real panel edges (they do not move horizontally while held)
        const frees: (Free | undefined)[] = panels.map((p, i) => {
          if (!p || i === 0) return undefined;
          const r = p.getBoundingClientRect();
          return SCENES[i].side === "left"
            ? { l: r.right, r: vw, t: HEADER_PX, b: vh }
            : { l: 0, r: r.left, t: HEADER_PX, b: vh };
        });
        // the board's spot while held, measured without its transform
        if (board && boardFrame && hold && work && frees[workI]) {
          board.style.transform = "";
          const f = boardFrame.getBoundingClientRect();
          const b = board.getBoundingClientRect();
          const h = hold.getBoundingClientRect();
          const sec = work.getBoundingClientRect();
          const stuck = parseFloat(getComputedStyle(hold).top) || 0;
          holdGeo = { stuck, off: h.top - sec.top, h: h.height, secTop: sec.top + y, secH: sec.height };
          seat = { x: f.left + f.width / 2, y: f.bottom - h.top + stuck, w: f.width };
          board.style.transformOrigin = `${f.left + f.width / 2 - b.left}px ${f.bottom - b.top}px`;
          frees[workI] = { ...frees[workI]!, seat };
        }
        legs = buildLegs(tops, heroLen, vw, vh, frees);
      }
    };

    /** Keep the board on the tabletop while the camera travels to / from it. */
    const placeBoard = (y: number, v: { S: number; tx: number; ty: number }) => {
      if (!board || !seat) return;
      const into = legs[workI];
      const away = legs[workI + 1];
      if (y < into.y0 - 1 || (away && y > away.y1 + 1)) {
        // far from the table (it is off screen or another scene is up): not shown
        // (opacity, not visibility: its squares stay in the Tab order, and focus
        // brings the camera here)
        board.style.opacity = "0";
        return;
      }
      board.style.opacity = "";
      // where the tabletop is now, and where the board would be without a transform
      const sx = TABLE_SEAT.x * v.S + v.tx;
      const sy = TABLE_SEAT.y * v.S + v.ty;
      const Y = window.scrollY;
      const g = holdGeo;
      const holdTop = Math.min(Math.max(g.stuck, g.secTop + g.off - Y), g.secTop + g.secH - Y - g.h);
      const ny = seat.y - g.stuck + holdTop;
      const k = v.S / into.b.S;
      // symmetric ease: the board is still visibly tilted while it comes into view
      const arrive = smooth(clamp01((y - into.y0) / (0.9 * Math.max(1, into.y1 - into.y0))));
      const tilt = 50 * (1 - arrive);
      board.style.transform = `translate(${(sx - seat.x).toFixed(1)}px, ${(sy - ny).toFixed(1)}px) scale(${k.toFixed(
        4,
      )}) perspective(1200px) rotateX(${tilt.toFixed(2)}deg)`;
      board.style.setProperty("--lit", arrive.toFixed(3));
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
        const p = clamp01((y - tops[0]) / Math.max(1, heroLen - vh));
        room.style.setProperty("--p", p.toFixed(4));
        room.style.setProperty("--cam", settle(clamp01(p / 0.65)).toFixed(4));
        // the headline leaves before the end line arrives (no overlap)
        room.style.setProperty("--copy-out", clamp01((p - 0.42) / 0.14).toFixed(4));
        room.style.setProperty("--after", clamp01((p - 0.6) / 0.16).toFixed(4));
        // hero notes bow out as the camera leaves the hero
        room.style.setProperty("--away", clamp01((y - legs[1].y0) / (0.4 * vh)).toFixed(4));
        const v = viewAt(y, legs, vw, vh);
        if (world) world.style.transform = toTransform(v, vw, vh);
        placeBoard(y, v);
        room.toggleAttribute("data-offscreen", !inView(v, MERO_WORLD.x, MERO_WORLD.y, vw, vh, 160));
        // each held panel fades over the first 40% of the camera's move away from it
        for (let i = 2; i < legs.length; i++) {
          const leg = legs[i];
          const out = clamp01((y - leg.y0) / (0.4 * (leg.y1 - leg.y0)));
          sections[i - 1]?.style.setProperty("--out", out.toFixed(3));
          // its text-side scrim fades in as the panel arrives (no dark band rising with it)
          sections[i]?.style.setProperty("--in", clamp01((y - (tops[i] - 0.3 * vh)) / (0.3 * vh)).toFixed(3));
        }
        setPose(pose(p, 0.04, 0.2, y > legs[1].y0 + 0.3 * vh));
        // statement: fills from just before its paper is held, done 0.45vh into the hold (§5.16)
        fill((y - (tops[1] - 0.35 * vh)) / (0.8 * vh));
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
        room.style.setProperty("--p", p.toFixed(4));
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

    const tick = () => {
      moving();
      // camera mode: a light scrub on top of Lenis (≈ ScrollTrigger scrub 0.5–0.8)
      cur += (target - cur) * (camera ? 0.18 : 1);
      if (Math.abs(target - cur) < 0.5) cur = target;
      apply(cur);
      track(target);
      if (cur !== target) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
        // Drop will-change once settled so the art re-rasterises sharp at its new scale.
        movingTimer = window.setTimeout(() => room.classList.remove("is-moving"), 160);
      }
    };

    const onScroll = () => {
      if (window.scrollY > 4) woke = true;
      target = window.scrollY;
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onResize = () => {
      resizedAt = performance.now();
      measure();
      target = cur = window.scrollY;
      apply(cur);
    };

    let praf = 0;
    let px = 0;
    let py = 0;
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      px = (e.clientX / window.innerWidth) * 2 - 1;
      py = (e.clientY / window.innerHeight) * 2 - 1;
      if (!praf)
        praf = requestAnimationFrame(() => {
          praf = 0;
          room.style.setProperty("--mx", px.toFixed(3));
          room.style.setProperty("--my", py.toFixed(3));
        });
    };

    /* Keyboard (§8.3): focus entering a scene moves the camera to it. */
    const settledRange = (i: number): [number, number] => {
      if (i === 0) return [tops[0], tops[0] + 0.5 * Math.max(0, heroLen - vh)];
      return [legs[i].y1 - 2, (legs[i + 1]?.y0 ?? tops[i] + (SCENES[i].len - 1) * sceneUnit(vw, vh)) + 2];
    };
    const onFocusIn = (e: FocusEvent) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>("[data-scene]");
      // focus on the section itself is HashLink's (it scrolls there itself)
      if (!el || el === e.target) return;
      const i = SCENES.findIndex((s) => s.id === (el.dataset.scene as SceneId));
      if (i < 0) return;
      const [a, b] = settledRange(i);
      const y = window.scrollY;
      if (y >= a && y <= b) return;
      if (lenis) lenis.scrollTo(a + 2, { duration: 0.7, easing: settle });
      else window.scrollTo({ top: a + 2 });
    };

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

    measure();
    restore();
    track(window.scrollY);
    target = cur = window.scrollY;
    if (cur > 4) woke = true;
    apply(cur);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    if (camera) {
      window.addEventListener("pointermove", onPointer, { passive: true });
      room.addEventListener("focusin", onFocusIn);
    }

    return () => {
      if (last) place = { mode, ...last, at: performance.now() };
      cancelAnimationFrame(raf);
      cancelAnimationFrame(praf);
      window.clearTimeout(movingTimer);
      io?.disconnect();
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointer);
      room.removeEventListener("focusin", onFocusIn);
      room.classList.remove("is-moving");
      room.removeAttribute("data-offscreen");
      if (world) world.style.transform = "";
      if (board) {
        board.style.transform = "";
        board.style.transformOrigin = "";
        board.style.opacity = "";
        board.style.removeProperty("--lit");
      }
      for (const v of ["--p", "--cam", "--copy-out", "--after", "--away", "--mx", "--my"])
        room.style.removeProperty(v);
      sections.forEach((s) => {
        s?.style.removeProperty("--out");
        s?.style.removeProperty("--in");
      });
      delete root.dataset.mero;
    };
  }, [mode, lenis]);

  return <span ref={ref} hidden />;
}
