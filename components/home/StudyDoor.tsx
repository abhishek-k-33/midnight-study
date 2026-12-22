import door300avif from "@/assets/room/door-300.avif";
import door300webp from "@/assets/room/door-300.webp";
import door840avif from "@/assets/room/door-840.avif";
import door840webp from "@/assets/room/door-840.webp";
import { PassageLink } from "@/components/chrome/PassageLink";
import { ArrowRight } from "@/components/icons";

/** The large picture is only for the door itself; under 1024px the door is a card with a thumbnail. */
const DESKTOP = "(min-width: 64rem)";

/**
 * The open door to the Midnight Study (design/plain/SPEC.md §6): one link.
 * Hover, focus and press are CSS (home.css). On desktop a click walks in: the framed
 * picture (`data-door-picture`) grows into the room (components/chrome/passage.ts);
 * lib/home/door.ts says what it shows (DOOR_CROP).
 *
 * The files are made for these sizes (tools/render-door.cjs), so they skip the image
 * optimizer: there is nothing left to resize.
 */
export function StudyDoor() {
  return (
    <PassageLink way="door" href="/study" className="home-door home-rise no-print" data-study-door="">
      <span className="label home-door__tag">The full experience</span>
      <span className="home-door__thumb">
        <span className="home-door__frame" data-door-picture="">
          <picture>
            <source media={DESKTOP} type="image/avif" srcSet={door840avif.src} width={840} height={940} />
            <source media={DESKTOP} type="image/webp" srcSet={door840webp.src} width={840} height={940} />
            <source type="image/avif" srcSet={door300avif.src} />
            <img
              src={door300webp.src}
              alt=""
              width={door300webp.width}
              height={door300webp.height}
              fetchPriority="high"
              className="home-door__img"
            />
          </picture>
          <span className="home-door__lamp" aria-hidden="true" />
          <span className="home-door__veil" aria-hidden="true" />
        </span>
        <span className="home-door__sill" aria-hidden="true" />
      </span>
      <span className="home-door__floor" aria-hidden="true" />
      <span className="home-door__cap">
        <span>
          <span className="home-door__title">
            Step into the <em>Midnight Study</em>
          </span>{" "}
          <span className="home-door__text">
            This portfolio as a night room you scroll through. Best on a laptop.
          </span>
        </span>
        <span className="home-go" aria-hidden="true">
          <ArrowRight />
        </span>
      </span>
      <span className="home-door__ring" aria-hidden="true" />
    </PassageLink>
  );
}
