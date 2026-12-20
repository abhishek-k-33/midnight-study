import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import hello from "@/assets/mero/hello.png";
import { BackToBoard } from "@/components/book/BackToBoard";
import { BookArrival } from "@/components/book/BookArrival";
import { BookMdx } from "@/components/book/BookMdx";
import { DiagramRail } from "@/components/book/DiagramRail";
import { Typeset } from "@/components/book/Typeset";
import { SkipLink } from "@/components/chrome/SkipLink";
import { ArrowRight } from "@/components/icons";
import { PlaceholderTag } from "@/components/content/PlaceholderTag";
import { ResultChip } from "@/components/content/ResultChip";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { PIECE_INFO } from "@/lib/chess";
import { gameIds, getContent, nextGame, resultText, type Project } from "@/lib/content";
import { SITE_URL } from "@/lib/site-url";

/**
 * A case study as a page of an annotated chess book (DESIGN.md §5.9):
 * running header, title block, summary box (no chess words), numbered moves
 * with !/? marks and diagrams (pinned beside the text on desktop), margin notes,
 * the final position with result numbers, and back / next game.
 * Static for every project with a case study; anything else is a 404.
 */

export function generateStaticParams() {
  return getContent()
    .projects.filter((p) => p.meta.caseStudy)
    .map((p) => ({ slug: p.meta.slug }));
}

function find(slug: string): Project | undefined {
  return getContent().projects.find((p) => p.meta.slug === slug && p.meta.caseStudy);
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = find(slug);
  if (!p) return { title: "Game not found" };
  const title = `${p.meta.title} · Game ${p.meta.gameNo}`;
  const path = `/work/${p.meta.slug}`;
  return {
    title,
    description: p.meta.summary,
    // canonical + og:url only when the site's origin is known (lib/site-url.ts):
    // a relative or localhost canonical is worse than none
    ...(SITE_URL && { alternates: { canonical: path } }),
    openGraph: {
      type: "article",
      title: `${title} · ${resultText(p)}`,
      description: p.meta.summary,
      ...(SITE_URL && { url: path }),
    },
  };
}

const LINK_NAMES = { live: "Live site", repo: "Code", npm: "npm package", docs: "Docs" } as const;

/**
 * A blocking route (instant = false): every game is prerendered at build time, and
 * the book is the page's LCP, so it ships in the HTML instead of streaming into a
 * shared shell. A click on the board still feels instant: the board prefetches the
 * game on hover / select, and the flip covers the rest (DESIGN.md §8.5).
 */
export const instant = false;

export default async function CaseStudy({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const p = find(slug);
  if (!p) notFound();
  const { projects } = getContent();
  const m = p.meta;
  const next = nextGame(projects, m.slug);
  const head = { gameNo: m.gameNo, title: m.title, opening: m.opening };
  // slug-scoped: the room and another game can stay mounted beside this page (Activity)
  const ids = gameIds(m.slug);
  const links = Object.entries(m.links).filter(([, href]) => !!href) as [keyof typeof LINK_NAMES, string][];

  return (
    <MotionProvider>
      <SkipLink target={ids.content} />
      <div className="book-page">
        <header className="book-top">
          <BackToBoard slug={m.slug} head={head} />
          <Link href="/quick#q-work" className="link-night text-[15px] font-semibold">
            Quick view
          </Link>
        </header>
        <main id={ids.content} tabIndex={-1} className="outline-none">
          <article className="book" aria-labelledby={ids.title}>
            <div className="book__runhead" aria-hidden="true">
              <span>
                <span className="book__runlong">The Midnight Study · </span>Annotated games
              </span>
              <span>p. {String(10 + m.gameNo * 12)}</span>
            </div>

            <header className="book__titleblock">
              <p className="book__game">Game {m.gameNo}</p>
              <h1 id={ids.title} className="book__title">
                <Typeset text={m.title} />
              </h1>
              <p className="book__opening">{m.opening}</p>
              <p className="book__meta">
                <span>{m.year}</span>
                <span aria-hidden="true">·</span>
                <ResultChip result={m.result} />
                <span className="book__piece">
                  {PIECE_INFO[m.piece].name} on {m.square}
                </span>
                {m.placeholder && <PlaceholderTag tone="paper">Draft wording</PlaceholderTag>}
              </p>
            </header>

            <section className="summary" aria-labelledby={ids.summary}>
              <div>
                <h2 id={ids.summary} className="summary__title">
                  In short
                </h2>
                <p className="summary__text">{m.summary}</p>
              </div>
              <dl className="summary__facts">
                <div>
                  <dt>Role</dt>
                  <dd>{m.role}</dd>
                </div>
                <div>
                  <dt>Stack</dt>
                  <dd className="summary__stack">
                    {m.stack.map((s) => (
                      <span key={s} className="summary__chip">
                        {s}
                      </span>
                    ))}
                  </dd>
                </div>
                <div>
                  <dt>Result</dt>
                  <dd>
                    <ResultChip result={m.result} />
                  </dd>
                </div>
                <div>
                  <dt>Links</dt>
                  <dd className="summary__stack">
                    {links.length ? (
                      links.map(([k, href]) => (
                        <a key={k} href={href} className="pill summary__pill" rel="noopener" target="_blank">
                          {LINK_NAMES[k]}
                          <span className="sr-only"> (opens in a new tab)</span>
                        </a>
                      ))
                    ) : (
                      <span className="summary__none">Links coming soon</span>
                    )}
                  </dd>
                </div>
              </dl>
            </section>

            <div className="book__moves">
              <BookMdx source={p.body} file={p.file} ids={ids} />
              <DiagramRail body={p.body} ids={ids} />
            </div>

            <Image src={hello} alt="" className="book__mero" sizes="120px" width={120} />

            <footer className="book__foot">
              <BackToBoard slug={m.slug} head={head} />
              {next && (
                <Link href={`/work/${next.meta.slug}`} className="pill pill--amber">
                  Next game<span className="sr-only">: {next.meta.title}</span>
                  <ArrowRight aria-hidden="true" className="nudge size-5" strokeWidth={2.25} />
                </Link>
              )}
            </footer>
          </article>
        </main>
      </div>
      <BookArrival slug={m.slug} />
    </MotionProvider>
  );
}
