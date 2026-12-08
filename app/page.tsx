import Link from "next/link";
import { Header } from "@/components/chrome/Header";
import { SkipLink } from "@/components/chrome/SkipLink";
import { NAV } from "@/components/chrome/nav";
import { ArrowRight } from "@/components/icons";
import { PlaceholderTag } from "@/components/content/PlaceholderTag";
import { Hero } from "@/components/room/Hero";
import { getContent } from "@/lib/content";

/**
 * Home: the room (milestone 1 prototype = header + hero).
 * The sections after the hero are placeholders that keep the nav working until
 * the room shell lands in milestone 2; each one points to the quick view.
 */
const NEXT: Record<(typeof NAV)[number]["id"], { a: string; b: string; text: string; href: string; m: number }> = {
  work: {
    a: "Projects.",
    b: "Every piece has a story.",
    text: "The chessboard of projects is being set up. Until then, every game is in the quick view.",
    href: "/quick#work",
    m: 3,
  },
  "how-i-work": {
    a: "How I work.",
    b: "One real project, five phases.",
    text: "Listen, think, design and code, ship, measure. The monitor on the desk will show it step by step.",
    href: "/quick#statement-title",
    m: 3,
  },
  about: {
    a: "About.",
    b: "Chapters of a story.",
    text: "A bookshelf of chapters, with the engraving in the first one.",
    href: "/quick#about",
    m: 4,
  },
  skills: {
    a: "Skills.",
    b: "Languages I speak.",
    text: "Flashcards rated like spoken languages, from A1 to C2.",
    href: "/quick#skills",
    m: 5,
  },
  contact: {
    a: "Your move.",
    b: "Let’s make something.",
    text: "An envelope, a sitting cat and a short form. For now, email works best.",
    href: "/quick#contact",
    m: 8,
  },
};

export default function Home() {
  const { site } = getContent();
  return (
    <>
      <SkipLink />
      <Header name={site.name} monogram={site.monogram} email={site.email} />

      <main id="content" tabIndex={-1} className="outline-none">
        <Hero headline={site.headline} subline={site.subline} />

        <div className="flex flex-col gap-2 px-2 pb-2">
          {NAV.map((n, i) => {
            const s = NEXT[n.id];
            return (
              <section
                key={n.id}
                id={n.id}
                tabIndex={-1}
                aria-labelledby={`${n.id}-title`}
                className="scroll-mt-24 rounded-panel bg-night-800 outline-none"
              >
                <div className="frame grid gap-8 py-(--section-y) lg:grid-cols-12 lg:gap-6">
                  <div className="lg:col-span-5">
                    <p className="label mb-6 flex items-center gap-3 text-mist-400" aria-hidden="true">
                      <span className="text-amber-400">{String(i + 1).padStart(2, "0")}</span>
                      <span className="h-px w-10 bg-night-600" />
                    </p>
                    <h2 id={`${n.id}-title`} className="font-display text-display-l">
                      <span className="tt-a text-cream-100">{s.a}</span>{" "}
                      <span className="tt-b tt-b--indent text-mist-400">{s.b}</span>
                    </h2>
                  </div>
                  <div className="lg:col-span-6 lg:col-start-7 lg:self-end">
                    <p className="max-w-[46ch] text-body text-mist-300">{s.text}</p>
                    <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
                      <Link href={s.href} className="pill">
                        Read it in the quick view
                        <span className="sr-only">: {s.a.replace(/\.$/, "")}</span>
                        <ArrowRight aria-hidden="true" className="nudge size-5" strokeWidth={2.25} />
                      </Link>
                      <span className="flex items-center gap-3 text-small text-mist-400">
                        <PlaceholderTag /> Scene arrives in milestone {s.m}
                      </span>
                    </div>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      </main>

      <footer className="frame">
        <div className="flex flex-col gap-6 py-10 md:flex-row md:items-center md:justify-between">
          <p className="label text-mist-400">
            © 2026 {site.name} <span aria-hidden="true">·</span> The Midnight Study
          </p>
          <p className="font-hand text-hand text-cream-100" style={{ rotate: "-2deg" }}>
            Mero says goodnight.
          </p>
        </div>
      </footer>
    </>
  );
}
