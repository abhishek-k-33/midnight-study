import Link from "next/link";
import type { CSSProperties } from "react";
import { PlaceholderTag } from "@/components/content/PlaceholderTag";
import { ArrowRight } from "@/components/icons";
import { sceneDef, type SceneId } from "@/lib/room/world";
import { Vignette } from "./WorldArt";

export interface SceneCopy {
  n: number;
  a: string;
  b: string;
  text: string;
  /** quick-view fallback */
  href: string;
  /** milestone that builds the real scene */
  m: number;
}

/**
 * A placeholder scene of the room (DESIGN.md §4.4, §6.3): an h2 section whose
 * text panel is held on screen while the camera rests on its spot in the world.
 * Camera mode: the section is `len` viewports tall and the panel is sticky.
 * Stack / reduced: a normal panel with a cropped vignette of the same art.
 * The text sits on a solid night panel, never straight on the art (§10.2).
 * Title size: `.scene__title` (room.css), not a text utility, so camera mode can size it.
 */
export function Scene({ id, copy }: { id: Exclude<SceneId, "top" | "statement">; copy: SceneCopy }) {
  const def = sceneDef(id);
  return (
    <section
      id={id}
      data-scene={id}
      data-side={def.side}
      tabIndex={-1}
      aria-labelledby={`${id}-title`}
      className="scene outline-none"
      style={{ "--len": def.len } as CSSProperties}
    >
      <div className="scene__hold">
        <div className="scene__panel">
          {def.crop && <Vignette crop={def.crop} className="scene__vignette" />}
          <div className="scene__text">
            <p className="label mb-6 flex items-center gap-3 text-mist-400" aria-hidden="true">
              <span className="text-amber-400">{String(copy.n).padStart(2, "0")}</span>
              <span className="h-px w-10 bg-night-600" />
            </p>
            <h2 id={`${id}-title`} className="scene__title font-display">
              <span className="tt-a text-cream-100">{copy.a}</span>{" "}
              <span className="tt-b tt-b--indent text-mist-400">{copy.b}</span>
            </h2>
            <p className="mt-6 max-w-[46ch] text-body text-mist-300">{copy.text}</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
              <Link href={copy.href} className="pill">
                Read it in the quick view
                <span className="sr-only">: {copy.a.replace(/\.$/, "")}</span>
                <ArrowRight aria-hidden="true" className="nudge size-5" strokeWidth={2.25} />
              </Link>
              <span className="flex items-center gap-3 text-small text-mist-400">
                <PlaceholderTag /> Scene arrives in milestone {copy.m}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
