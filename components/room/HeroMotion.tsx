"use client";

import { useEffect, useRef } from "react";

/**
 * Scroll brain for the hero (DESIGN.md §8.3), kept tiny on purpose: it only
 * writes CSS variables and one data attribute. All the drawing and moving is
 * CSS (app/styles/room.css), so there is no animation library on the page yet.
 *
 * Writes on `.hero`:
 *   --p      0..1 smoothed scroll progress through the hero ("scrub")
 *   --cam    0..1 camera push, eased (0–65% of the hero, wide layout)
 *   --after  0..1 end line "That’s the room." (55–75%, wide layout)
 *   --mx/--my -1..1 pointer position for token parallax (wide layout)
 *   data-pose      sleeping | stretch | hello   (which Mero is shown)
 *   data-offscreen pauses the CSS loops when the hero is out of view (§10.2)
 * Writes on <html>: data-mero = asleep | awake (header avatar eyes, §5.1).
 *
 * Reduced motion: nothing runs; CSS shows Mero awake and sitting (§8.7).
 * Mero is she/her.
 */

const WIDE = "(min-width: 1024px) and (min-height: 640px) and (pointer: fine)";
const REDUCE = "(prefers-reduced-motion: reduce)";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** ease-settle-ish (cubic out) for the camera. */
const settle = (t: number) => 1 - Math.pow(1 - t, 3);

export function HeroMotion() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const hero = ref.current?.closest<HTMLElement>(".hero");
    if (!hero) return;
    const scene = hero.querySelector<HTMLElement>(".hero__scene");
    const cat = hero.querySelector<HTMLElement>(".mero");
    const root = document.documentElement;
    const wideMq = window.matchMedia(WIDE);
    const reduceMq = window.matchMedia(REDUCE);

    let cleanup: (() => void) | undefined;

    const setPose = (pose: string) => {
      if (hero.dataset.pose === pose) return;
      hero.dataset.pose = pose;
      root.dataset.mero = pose === "sleeping" ? "asleep" : "awake";
      // Pose swap squash-and-stretch (§8.4): 250ms spring, transform only.
      cat?.animate([{ transform: "scale(1.06, 0.92)" }, { transform: "none" }], {
        duration: 250,
        easing: "cubic-bezier(0.3, 1.5, 0.5, 1)",
      });
    };

    const start = () => {
      let target = 0;
      let cur = 0;
      let raf = 0;
      let woke = window.scrollY > 4;
      let movingTimer: number | undefined;

      const measure = () => {
        const vh = window.innerHeight;
        if (wideMq.matches) {
          const r = hero.getBoundingClientRect();
          const len = Math.max(1, hero.offsetHeight - vh);
          target = clamp01(-r.top / len);
        } else if (scene) {
          // Stack layout: wake as the desk line (≈80% down the vignette) rises from the bottom of the screen to 55%.
          const r = scene.getBoundingClientRect();
          const catY = r.top + r.height * 0.8;
          target = clamp01((vh - catY) / (vh * 0.45));
        }
      };

      const apply = (p: number) => {
        const wide = wideMq.matches;
        hero.style.setProperty("--p", p.toFixed(4));
        hero.style.setProperty("--cam", wide ? settle(clamp01(p / 0.65)).toFixed(4) : "0");
        hero.style.setProperty("--after", wide ? clamp01((p - 0.55) / 0.2).toFixed(4) : "0");
        let pose = "sleeping";
        if (woke) {
          const [a, b] = wide ? [0.04, 0.2] : [0.3, 0.7];
          pose = p < a ? "sleeping" : p < b ? "stretch" : "hello";
        }
        setPose(pose);
      };

      const moving = () => {
        // Keep will-change on for as long as the eased value is still travelling.
        window.clearTimeout(movingTimer);
        movingTimer = undefined;
        hero.classList.add("is-moving");
      };

      const tick = () => {
        moving();
        cur += (target - cur) * 0.14;
        if (Math.abs(target - cur) < 0.0005) cur = target;
        apply(cur);
        if (cur !== target) {
          raf = requestAnimationFrame(tick);
        } else {
          raf = 0;
          // Drop will-change once settled so the art re-rasterises sharp at its new scale.
          window.clearTimeout(movingTimer);
          movingTimer = window.setTimeout(() => hero.classList.remove("is-moving"), 160);
        }
      };

      const onScroll = () => {
        if (window.scrollY > 4) woke = true;
        measure();
        if (!raf) {
          moving();
          raf = requestAnimationFrame(tick);
        }
      };

      let praf = 0;
      let px = 0;
      let py = 0;
      const onPointer = (e: PointerEvent) => {
        if (!wideMq.matches || e.pointerType !== "mouse") return;
        px = (e.clientX / window.innerWidth) * 2 - 1;
        py = (e.clientY / window.innerHeight) * 2 - 1;
        if (!praf)
          praf = requestAnimationFrame(() => {
            praf = 0;
            hero.style.setProperty("--mx", px.toFixed(3));
            hero.style.setProperty("--my", py.toFixed(3));
          });
      };

      // Several entries can arrive in one batch: the last one is the current state.
      const io = new IntersectionObserver((entries) => {
        const e = entries[entries.length - 1];
        hero.toggleAttribute("data-offscreen", !e.isIntersecting);
      });
      io.observe(hero);

      measure();
      cur = target;
      apply(cur);
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
      window.addEventListener("pointermove", onPointer, { passive: true });
      wideMq.addEventListener("change", onScroll);

      return () => {
        cancelAnimationFrame(raf);
        cancelAnimationFrame(praf);
        window.clearTimeout(movingTimer);
        io.disconnect();
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
        window.removeEventListener("pointermove", onPointer);
        wideMq.removeEventListener("change", onScroll);
        hero.classList.remove("is-moving");
        for (const v of ["--p", "--cam", "--after", "--mx", "--my"]) hero.style.removeProperty(v);
      };
    };

    const sync = () => {
      cleanup?.();
      cleanup = undefined;
      if (reduceMq.matches) {
        hero.dataset.pose = "sit";
        root.dataset.mero = "awake";
      } else {
        hero.dataset.pose = "sleeping";
        root.dataset.mero = "asleep";
        cleanup = start();
      }
    };
    sync();
    reduceMq.addEventListener("change", sync);
    return () => {
      reduceMq.removeEventListener("change", sync);
      cleanup?.();
      delete root.dataset.mero;
    };
  }, []);

  return <span ref={ref} hidden />;
}
