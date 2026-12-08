import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { HandNote } from "@/components/content/HandNote";
import { TwoTone } from "@/components/content/TwoTone";
import { getContent } from "@/lib/content";

/**
 * Home. Placeholder until milestone 1 builds the room; it already carries the
 * real hero headline and points to the quick view.
 */
export default function Home() {
  const { site } = getContent();
  return (
    <>
      <a href="#content" className="skip-link pill">
        Skip to content
      </a>
      <main
        id="content"
        tabIndex={-1}
        className="relative isolate flex min-h-svh flex-col overflow-hidden outline-none"
      >
        <div
          aria-hidden="true"
          className="lamp pointer-events-none absolute -left-[30rem] -top-[34rem] -z-10 size-[70rem] opacity-50 md:-left-[26rem] md:-top-[30rem]"
          style={{ background: "var(--lamp-glow)" }}
        />
        <div aria-hidden="true" className="checker-rule absolute inset-x-0 bottom-0 -z-10 opacity-60" />

        <div className="frame flex flex-1 flex-col pb-16 pt-8">
          <p className="label flex items-center gap-3 text-mist-400">
            <span className="grid size-11 place-items-center rounded-full border-2 border-amber-400 bg-night-800 font-display text-[17px] font-bold normal-case tracking-[-0.01em] text-cream-100">
              {site.monogram}
            </span>
            The Midnight Study
          </p>

          <div className="my-auto py-16">
            <TwoTone
              as="h1"
              a={site.headline.statement}
              b={site.headline.followUp}
              className="max-w-[17ch] text-display-xl lg:max-w-none"
            />
            <p className="mt-8 max-w-[40ch] text-body-l text-mist-300">{site.subline}</p>

            <div className="mt-12 flex flex-col items-start gap-10 md:flex-row md:items-center md:gap-12">
              <Link href="/quick" className="pill pill--amber">
                Open the quick view
                <ArrowRight aria-hidden="true" className="nudge size-5" strokeWidth={2.25} />
              </Link>
              <HandNote rotate={-3}>The room is still being built. Mero is asleep.</HandNote>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
