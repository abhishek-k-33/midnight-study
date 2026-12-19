import Image, { type StaticImageData } from "next/image";
import type { CSSProperties } from "react";
import curiousLeft from "@/assets/mero/curious-left.png";
import happy from "@/assets/mero/happy.png";
import peek from "@/assets/mero/peek.png";
import sitHappy from "@/assets/mero/sit-happy.png";
import sitLove from "@/assets/mero/sit-love.png";
import sit from "@/assets/mero/sit.png";
import { catBox, idlePose, PLACES, sourceBox, type CatPlaceId, type CatPose, type PoseSpot } from "@/lib/room/cats";
import { PetButton } from "./PetButton";

const SRC: Record<CatPose, StaticImageData> = {
  sit,
  "sit-happy": sitHappy,
  "sit-love": sitLove,
  "curious-left": curiousLeft,
  happy,
  peek,
};

/**
 * Mero in her place (design/m9/SPEC.md, DESIGN.md §8.4): already sitting there
 * when the visitor arrives; petting her (click, tap, Enter / Space on the
 * button) makes her happy. Mero is she/her.
 *
 * One box laid out in world units (lib/room/cats.ts): every pose is a layer in
 * it, one shown at a time (app/styles/cat.css picks it from data attributes);
 * poses with something in front of her sit in a clip box cut at the clip line.
 * `--cu` (px per world unit) sizes it all:
 *   camera  the world's unit; RoomMotion pins the box on her world spot with a
 *           transform (it moves and zooms with the camera) and hands off
 *           between places so one cat is on screen.
 *   stack   the idle pose's stack width / its world width; the anchor element
 *           (this wrapper, placed by cat.css per place) is the line she hangs
 *           on: the board frame's top, the shelf crown.
 * `layout` says which modes this instance serves (About needs a separate
 * stack instance inside the shelf case).
 *
 * The art is decorative (aria-hidden, alt=""); the only thing exposed is the
 * pet button, which exists only once JS runs (PetButton).
 */
export function SceneCat({
  place,
  layout,
  className = "",
}: {
  place: CatPlaceId;
  layout: "camera" | "stack" | "both";
  className?: string;
}) {
  const p = PLACES[place];
  const box = catBox(p);
  const idle = idlePose(p);
  const idleBox = sourceBox(idle);
  const role = (pose: CatPose) =>
    [
      pose === idle.pose && "idle",
      pose === p.pet && "pet",
      pose === p.curious && "curious",
      pose === p.blink?.pose && "blink",
    ]
      .filter(Boolean)
      .join(" ");
  const layer = (s: PoseSpot) => {
    const k = s.w / (SRC[s.pose].width - 32);
    return (
      <div
        key={s.pose}
        className={`scene-cat__pose scene-cat__pose--${s.pose}`}
        data-role={role(s.pose) || undefined}
        style={
          {
            "--l": +(s.x - 16 * k - box.x).toFixed(2),
            "--t": +(sourceBox(s).y - 16 * k - box.y).toFixed(2),
            "--w": +(SRC[s.pose].width * k).toFixed(2),
          } as CSSProperties
        }
      >
        <Image
          src={SRC[s.pose]}
          alt=""
          sizes={p.sizes}
          loading="lazy"
          draggable={false}
          className="scene-cat__img"
        />
      </div>
    );
  };
  const clipped = p.poses.filter((s) => s.clip && p.clip !== undefined);
  const free = p.poses.filter((s) => !(s.clip && p.clip !== undefined));

  return (
    <div
      className={`scene-cat scene-cat--${place} scene-cat--${layout} ${className}`}
      data-place={place}
      data-blinks={p.blink ? "" : undefined}
      style={
        {
          // box size and the stack anchoring, world units (cat.css multiplies by --cu)
          "--cw": +box.w.toFixed(2),
          "--ch": +box.h.toFixed(2),
          "--iw": idle.w,
          // stack: right edge of the idle pose → box right; box bottom → the anchor line
          "--rx": +(box.x + box.w - (idleBox.x + idleBox.w)).toFixed(2),
          "--by": +(box.y + box.h - p.anchor).toFixed(2),
          "--sw-s": `${p.stack.w[0]}px`,
          "--sw-m": `${p.stack.w[1]}px`,
          "--in-s": `${p.stack.inset[0]}px`,
          "--in-m": `${p.stack.inset[1]}px`,
          // the squash pivots on her feet
          "--fx": +(idleBox.x + idleBox.w / 2 - box.x).toFixed(2),
          "--fy": +(idle.base - box.y).toFixed(2),
          "--blink": p.blink ? `${p.blink.period}s` : undefined,
          "--tone": p.tone,
        } as CSSProperties
      }
    >
      <div className="scene-cat__box">
        <div className="scene-cat__art" aria-hidden="true">
          {clipped.length > 0 && (
            <div className="scene-cat__clip" style={{ "--clh": +(p.clip! - box.y).toFixed(2) } as CSSProperties}>
              {clipped.map(layer)}
            </div>
          )}
          {free.map(layer)}
        </div>
        <span
          className="scene-cat__prrr"
          aria-hidden="true"
          style={{ "--px": +(p.prrr.x - box.x).toFixed(2), "--py": +(p.prrr.y - box.y).toFixed(2) } as CSSProperties}
        >
          prrr
        </span>
        <PetButton
          settle={p.curious ? 400 : 0}
          style={
            {
              "--hx": +(p.hit.x - box.x).toFixed(2),
              "--hy": +(p.hit.y - box.y).toFixed(2),
              "--hw": p.hit.w,
              "--hh": p.hit.h,
            } as CSSProperties
          }
        />
      </div>
    </div>
  );
}
