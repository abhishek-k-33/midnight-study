import type { CSSProperties } from "react";
import { ContactCard } from "@/components/contact/ContactCard";
import { ContactLinks } from "@/components/contact/ContactLinks";
import { ROOM_COPY } from "@/components/contact/copy";
import type { Site } from "@/lib/content/schemas";
import { sceneDef } from "@/lib/room/world";
import { Vignette } from "./WorldArt";

/**
 * Contact (DESIGN.md §5.11, design/m8/ARCHITECTURE.md): "Let’s talk.", the
 * amber pill that opens a letter-paper form in place (with or without JS),
 * and the short list of links. The camera frames the window sill and the
 * envelope (the hero cat at the keyboard is out of shot); the stack layout
 * shows the same corner in the panel's vignette. No place-cat here: Mero on
 * the sill was tried in step 8 and dropped by the owner (DESIGN.md §8.4).
 * Contact is the last scene: its panel scrolls as normal content (room.css),
 * so a tall open form still reaches its Send button on a short window.
 * DOM order = reading order = tab order.
 */
export function ContactScene({ site }: { site: Site }) {
  const def = sceneDef("contact");
  const [, , w, h] = def.crop!;
  return (
    <section
      id="contact"
      data-scene="contact"
      data-side={def.side}
      tabIndex={-1}
      aria-labelledby="contact-title"
      className="scene scene--contact outline-none"
      style={{ "--len": def.len } as CSSProperties}
    >
      <div className="scene__hold">
        <div className="scene__panel">
          <div className="scene__text contact__text">
            <p className="label mb-6 flex items-center gap-3 text-mist-400" aria-hidden="true">
              <span className="text-amber-400">05</span>
              <span className="h-px w-10 bg-night-600" />
            </p>
            <h2 id="contact-title" className="scene__title font-display text-cream-100">
              Let’s talk.
            </h2>
            <p className="mt-5 max-w-[44ch] text-body text-mist-300">
              Have a project, a role or a question? Write it on the card below and I’ll reply by email.
            </p>
            <div className="mt-7">
              <ContactCard copy={ROOM_COPY} email={site.email} permalink="/study#contact" />
            </div>
            <ContactLinks site={site} />
          </div>
          <div className="scene__vignette contact__sill" style={{ "--ar": w / h } as CSSProperties}>
            <Vignette crop={def.crop!} />
          </div>
        </div>
      </div>
    </section>
  );
}
