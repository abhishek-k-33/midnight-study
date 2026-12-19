import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import engraving from "@/assets/art/engraving.png";
import { SceneCat } from "@/components/cat/SceneCat";
import { Mdx } from "@/components/content/Mdx";
import { PlaceholderTag } from "@/components/content/PlaceholderTag";
import { X } from "@/components/icons";
import type { AboutChapter } from "@/lib/content";
import type { Reading } from "@/lib/content/schemas";
import { CAMERA_QUERY } from "@/lib/motion/modes";
import {
  bookDialogId,
  chapterWord,
  READING_SIZE,
  readingProgress,
  roman,
  SBR_SIZE,
  spineSize,
  type ShelfBook,
} from "@/lib/room/shelf";
import { sceneDef } from "@/lib/room/world";
import { Bookshelf } from "./Bookshelf";

/**
 * Without JS: the books still open in browsers with invoker commands (the
 * spines carry command="show-modal"), and the quick view has every chapter.
 * Camera layout: nothing seats the shelf on the drawn art, so it gets its own
 * wooden case (as in stack) and the panel sits beside it.
 */
const NO_JS = `@media ${CAMERA_QUERY} {
  .scene--about .shelf { --bu: 1.1px; }
  .scene--about .shelf__case { padding: calc(14 * var(--bu)) calc(14 * var(--bu)) 0; background: var(--color-wood-800); border: 3px solid var(--color-ink-900); border-radius: 6px; }
  .scene--about .shelf__books { border-bottom: calc(18 * var(--bu)) solid var(--color-wood-700); }
}`;

/**
 * About (DESIGN.md §5.10, §4.4): the bookshelf. One book per chapter in
 * content/about, a glowing Currently reading book and the Steel Ball Run homage.
 *
 *  camera   the text panel on the right; the row of spines (HTML) stands on the
 *           drawn shelf's top board (RoomMotion seats it, like the board on the
 *           side table). A book flies out, turns and opens over the room.
 *  stack    the panel with its own wooden shelf: two rows on phones, one on
 *           tablets. A book opens as a plain sheet.
 *  reduced  the same, instant.
 * Each book is a native modal <dialog> (focus contained, Escape, a name from
 * its title), rendered here on the server with its chapter's MDX; Bookshelf
 * (client) opens and closes them. DOM order = reading order.
 */
export function AboutScene({ chapters, reading }: { chapters: AboutChapter[]; reading: Reading | null }) {
  const def = sceneDef("about");

  const books: ShelfBook[] = chapters.map((ch, i) => {
    const spine = ch.meta.short ?? ch.meta.title;
    return {
      id: ch.meta.slug,
      kind: "chapter",
      spine,
      label:
        spine === ch.meta.title
          ? `Chapter ${ch.meta.order}: ${ch.meta.title}`
          : `Chapter ${ch.meta.order}, ${spine}: ${ch.meta.title}`,
      colour: ch.meta.spine,
      n: ch.meta.order,
      size: spineSize(i),
    };
  });
  if (reading)
    books.push({
      id: "reading",
      kind: "reading",
      spine: "Now reading",
      label: `Now reading: ${reading.title}, by ${reading.author}`,
      colour: "reading",
      size: READING_SIZE,
    });
  books.push({
    id: "sbr",
    kind: "sbr",
    spine: "Steel Ball Run · 1",
    label: "Steel Ball Run, Volume 1. Favourite read.",
    colour: "sbr",
    size: SBR_SIZE,
  });
  const anyPlaceholder = chapters.some((c) => c.meta.placeholder) || !!reading?.placeholder;

  return (
    <section
      id="about"
      data-scene="about"
      data-side={def.side}
      tabIndex={-1}
      aria-labelledby="about-title"
      className="scene scene--about outline-none"
      style={{ "--len": def.len } as CSSProperties}
    >
      <div className="scene__hold about">
        <div className="scene__panel about__intro">
          <div className="scene__text">
            <p className="label mb-5 flex items-center gap-3 text-mist-400" aria-hidden="true">
              <span className="text-amber-400">03</span>
              <span className="h-px w-10 bg-night-600" />
            </p>
            <h2 id="about-title" className="scene__title font-display">
              <span className="tt-a text-cream-100">About.</span>{" "}
              <span className="tt-b tt-b--indent text-mist-400">Chapters of a story.</span>
            </h2>
            {/* PLACEHOLDER copy */}
            <p className="about__lede text-mist-300">
              {chapterWord(chapters.length)} chapters on the shelf, and the book I am reading now. Take one
              down to read it.
            </p>
            <div className="about__meta">
              <Link href="/quick#q-about" className="link-night text-small">
                All chapters on one page
                <span className="sr-only"> (quick view)</span>
              </Link>
              {anyPlaceholder && <PlaceholderTag>Placeholder chapters</PlaceholderTag>}
            </div>
          </div>
        </div>

        <Bookshelf books={books}>
          <SceneCat place="about" layout="stack" />
        </Bookshelf>
        {/* camera: Mero peeking over the drawn shelf's crown (last in the scene's Tab order) */}
        <SceneCat place="about" layout="camera" />
      </div>

      {chapters.map((ch) => (
        <ChapterBook key={ch.meta.slug} chapter={ch} />
      ))}
      {reading && <ReadingBook reading={reading} />}

      <noscript>
        <style>{NO_JS}</style>
      </noscript>
    </section>
  );
}

/* ------------------------------------------------------------------------ */

/**
 * The open book: a native modal dialog. Default CSS = the open spread (what
 * no-JS and reduced motion get); Bookshelf animates the flight and the cover.
 * `.tome__closed` is the closed book used only for that flight (aria-hidden).
 */
function Tome({
  id,
  colour,
  cover,
  left,
  right,
  titleId,
}: {
  id: string;
  colour: string;
  cover: { title: string; sub?: string };
  left: React.ReactNode;
  right: React.ReactNode;
  titleId: string;
}) {
  const dialogId = bookDialogId(id);
  return (
    <dialog id={dialogId} className="tome" data-colour={colour} aria-labelledby={titleId}>
      <button
        type="button"
        className="tome__close"
        data-close
        aria-label="Close the book"
        {...{ commandfor: dialogId, command: "close" }}
      >
        <X aria-hidden="true" className="size-5" strokeWidth={2.25} />
        <span aria-hidden="true">Close</span>
      </button>
      <div className="tome__stage">
        <div className="tome__book">
          <div className="tome__page tome__page--left">{left}</div>
          <div className="tome__page tome__page--right">{right}</div>
          <div className="tome__shade" aria-hidden="true" />
        </div>
        <div className="tome__closed" aria-hidden="true">
          <div className="tome__spineface">
            <span>{cover.title}</span>
          </div>
          <div className="tome__lid">
            <div className="tome__front">
              <span className="tome__front-title">{cover.title}</span>
              {cover.sub && <span className="tome__front-sub">{cover.sub}</span>}
            </div>
            <div className="tome__inside" />
          </div>
        </div>
      </div>
    </dialog>
  );
}

function ChapterBook({ chapter }: { chapter: AboutChapter }) {
  const { slug, title, order, summary, placeholder } = chapter.meta;
  const titleId = `${bookDialogId(slug)}-title`;
  const origins = slug === "origins";
  return (
    <Tome
      id={slug}
      colour={chapter.meta.spine}
      titleId={titleId}
      cover={{ title, sub: `Chapter ${chapterWord(order).toLowerCase()}` }}
      left={
        <div className={`tome__title-page${origins ? " tome__title-page--portrait" : ""}`}>
          <p className="tome__kicker">Chapter {chapterWord(order).toLowerCase()}</p>
          <h2 id={titleId} className="tome__title">
            {title}
          </h2>
          <p className="tome__summary">{summary}</p>
          {origins ? (
            <figure className="tome__portrait">
              <div className="tome__oval">
                <Image
                  src={engraving}
                  alt="Engraving-style portrait of Abhishek"
                  sizes="(min-width: 60rem) 260px, 200px"
                  className="tome__oval-img"
                />
              </div>
              <figcaption className="tome__caption">The author, drawn in ink.</figcaption>
            </figure>
          ) : (
            <span className="tome__numeral" aria-hidden="true">
              {roman(order)}
            </span>
          )}
          <p className="tome__folio" aria-hidden="true">
            {order * 2 - 1}
          </p>
        </div>
      }
      right={
        <>
          <p className="tome__runhead" aria-hidden="true">
            <span>The Midnight Study</span>
            <span>{title}</span>
          </p>
          <div
            className="tome__read"
            tabIndex={0}
            role="region"
            aria-label={`${title}, the chapter`}
            data-autofocus
          >
            <div className="tome__text">
              <Mdx source={chapter.body} file={chapter.file} tone="paper" />
            </div>
            {placeholder && (
              <PlaceholderTag tone="paper" className="mt-6">
                Placeholder chapter
              </PlaceholderTag>
            )}
          </div>
          <p className="tome__folio" aria-hidden="true">
            {order * 2}
            <span className="tome__more"> · continued ↓</span>
          </p>
        </>
      }
    />
  );
}

function ReadingBook({ reading }: { reading: Reading }) {
  const titleId = `${bookDialogId("reading")}-title`;
  const pct = Math.round(readingProgress(reading.page, reading.pages) * 100);
  return (
    <Tome
      id="reading"
      colour="reading"
      titleId={titleId}
      cover={{ title: reading.title, sub: reading.author }}
      left={
        <div className="tome__title-page tome__title-page--cover">
          <p className="tome__kicker">On the desk tonight</p>
          {/* the real cover (Open Library) arrives with the live data, milestone 7 */}
          <figure className="tome__coverart">
            <div className="tome__coverart-mat">
              <div className="tome__coverart-book">
                <span className="tome__coverart-title">{reading.title}</span>
                <span className="tome__coverart-rule" aria-hidden="true" />
                <span className="tome__coverart-author">{reading.author}</span>
              </div>
            </div>
            <figcaption className="tome__caption">Cover placeholder</figcaption>
          </figure>
          <p className="tome__folio" aria-hidden="true">
            {reading.page}
          </p>
        </div>
      }
      right={
        <>
          <p className="tome__runhead" aria-hidden="true">
            <span>The Midnight Study</span>
            <span>Currently reading</span>
          </p>
          <div
            className="tome__read"
            tabIndex={0}
            role="region"
            aria-label="Currently reading, details"
            data-autofocus
          >
            <h2 id={titleId} className="tome__title tome__title--sm">
              {reading.title}
            </h2>
            <p className="tome__by">by {reading.author}</p>
            <div className="tome__progress">
              <p className="tome__progress-text">
                p. {reading.page} of {reading.pages}
                <span className="sr-only"> ({pct}% read)</span>
              </p>
              <div className="tome__progress-line" aria-hidden="true">
                <span style={{ width: `${pct}%` }} />
              </div>
            </div>
            <div className="tome__text tome__text--note">
              <p>{reading.note}</p>
            </div>
            {reading.placeholder && (
              <PlaceholderTag tone="paper" className="mt-6">
                Placeholder · live in milestone 7
              </PlaceholderTag>
            )}
          </div>
          <p className="tome__folio" aria-hidden="true">
            {reading.page + 1}
            <span className="tome__more"> · continued ↓</span>
          </p>
        </>
      }
    />
  );
}
