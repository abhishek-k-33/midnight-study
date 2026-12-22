import type { ReactNode } from "react";
import { Mdx } from "@/components/content/Mdx";
import { plainSummary, type AboutChapter, type Project, type Reading } from "@/lib/content";
import { bookPages, readPercent } from "@/lib/home/view";
import { SectionHead } from "./SectionHead";

/**
 * 04: the About chapters as one open book (SPEC §4.8). Two pages side by side from
 * 1024px, one under the other below that. It lies still: turning pages is the Study's.
 */
export function AboutBook({
  name,
  about,
  projects,
  reading,
}: {
  name: string;
  about: AboutChapter[];
  projects: Project[];
  reading: Reading | null;
}) {
  const { left, right } = bookPages(about);
  return (
    <section id="q-about" tabIndex={-1} aria-labelledby="q-about-title" className="frame home-about">
      <SectionHead n={4} kicker="About" id="q-about-title" title="About me." sub="The short book." />
      <div className="home-book">
        <div className="home-book__spread">
          <div className="home-page home-page--left">
            <p className="home-page__head" aria-hidden="true">
              <span>{name}</span>
              <span>About</span>
            </p>
            {left.map(({ chapter: c, n }) => (
              <Chapter key={c.meta.slug} chapter={c} n={n} story>
                <Mdx source={c.body} file={c.file} />
              </Chapter>
            ))}
            <span className="home-page__folio" aria-hidden="true">
              1
            </span>
          </div>
          <div className="home-page home-page--right">
            <p className="home-page__head" aria-hidden="true">
              <span>About</span>
              <span>{name}</span>
            </p>
            {right.map(({ chapter: c, n }) => (
              <Chapter key={c.meta.slug} chapter={c} n={n}>
                {c.meta.slug === "experience" ? (
                  <Built projects={projects} />
                ) : (
                  <Mdx source={c.body} file={c.file} />
                )}
              </Chapter>
            ))}
            {reading && <ReadingSlip reading={reading} />}
            <span className="home-page__folio" aria-hidden="true">
              2
            </span>
          </div>
        </div>
        <span className="home-book__ribbon" aria-hidden="true" />
      </div>
    </section>
  );
}

function Chapter({
  chapter: c,
  n,
  story = false,
  children,
}: {
  chapter: AboutChapter;
  n: number;
  /** a chapter in prose: it opens with a drop cap */
  story?: boolean;
  children: ReactNode;
}) {
  const id = `q-ch-${c.meta.slug}`;
  return (
    <article aria-labelledby={id} className={`home-chapter ${story ? "home-chapter--story" : ""}`}>
      <p className="home-chapter__n">Chapter {n}</p>
      <h3 id={id} className="home-chapter__title">
        {c.meta.short ?? c.meta.title}
      </h3>
      <div className="home-chapter__text">{children}</div>
    </article>
  );
}

/** "What I've built": one line per project. */
function Built({ projects }: { projects: Project[] }) {
  return (
    <ul className="home-built">
      {projects.map((p) => (
        <li key={p.meta.slug}>
          <strong>{p.meta.title}</strong> <span>{p.meta.line ?? plainSummary(p)}</span>
        </li>
      ))}
    </ul>
  );
}

/** The slip tucked into the right page: the book I am reading (the database's, or content/reading.ts). */
function ReadingSlip({ reading: r }: { reading: Reading }) {
  return (
    <aside id="q-reading" tabIndex={-1} aria-labelledby="q-reading-title" className="home-slip">
      <h3 id="q-reading-title" className="home-slip__label">
        Reading now
      </h3>
      <p className="home-slip__book">
        <cite>{r.title}</cite> <span>by {r.author}</span>
      </p>
      <div className="home-slip__bar" aria-hidden="true">
        <i style={{ width: `${readPercent(r.page, r.pages)}%` }} />
      </div>
      <p className="home-slip__page">
        p. {r.page} of {r.pages}
      </p>
      <p className="home-slip__note">“{r.note}”</p>
    </aside>
  );
}
