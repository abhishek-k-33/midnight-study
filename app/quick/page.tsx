import type { Metadata } from "next";
import Link from "next/link";
import { HashLink } from "@/components/chrome/HashLink";
import { SkipLink } from "@/components/chrome/SkipLink";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, FileText, Mail } from "@/components/icons";
import { BoardDiagram } from "@/components/chess/BoardDiagram";
import { PieceIcon } from "@/components/chess/PieceIcon";
import { HandNote } from "@/components/content/HandNote";
import { LevelBar } from "@/components/content/LevelBar";
import { Mdx } from "@/components/content/Mdx";
import { PlaceholderTag } from "@/components/content/PlaceholderTag";
import { PrincipleCard } from "@/components/content/PrincipleCard";
import { ResultChip } from "@/components/content/ResultChip";
import { Statement } from "@/components/content/Statement";
import { TwoTone } from "@/components/content/TwoTone";
import { howNotes, howPrinciples, howSteps } from "@/content/how-i-work";
import { PIECE_INFO, type Square } from "@/lib/chess";
import {
  LEVEL_WORDS,
  SKILL_GROUPS,
  boardFromProjects,
  getContent,
  projectsUsingSkill,
  queenMoves,
  type Project,
} from "@/lib/content";

export const metadata: Metadata = {
  title: "Quick view",
  description:
    "The quick version of Abhishek Kushwah's portfolio: projects, about, skills and contact on one plain, fast page.",
};

const pad2 = (n: number) => String(n).padStart(2, "0");
const projectId = (p: Project) => `q-game-${p.meta.slug}`;

/**
 * /quick — plain, fast, single column (DESIGN.md §5.13, brief "Quick view").
 * Server components only: no client JavaScript of our own.
 */
export default function QuickPage() {
  const { site, projects, about, skills, reading } = getContent();
  const board = boardFromProjects(projects);
  const queen = projects.find((p) => p.meta.piece === "queen")!;
  const titles = Object.fromEntries(projects.map((p) => [p.meta.slug, p.meta.title]));
  const year = 2026; // static page: a constant keeps it prerenderable

  return (
    <div className="relative isolate overflow-x-clip">
      <SkipLink target="q-content" />

      <div
        aria-hidden="true"
        className="lamp pointer-events-none absolute -left-[30rem] -top-[34rem] -z-10 size-[70rem] opacity-50 md:-left-[26rem] md:-top-[30rem]"
        style={{ background: "var(--lamp-glow)" }}
      />

      {/* ---------- Top bar ---------- */}
      <header className="frame no-print">
        <nav
          aria-label="Quick view"
          className="flex min-h-18 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b py-2 hairline"
        >
          <div className="flex items-center gap-3 sm:gap-5">
            <Link
              href="/"
              aria-label={`${site.monogram}, ${site.name}, home`}
              className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-amber-400 bg-night-800 font-display text-[17px] font-bold tracking-[-0.01em] text-cream-100 transition-transform duration-500 ease-spring hover:-rotate-6"
            >
              {site.monogram}
            </Link>
            <Link
              href="/"
              className="group inline-flex min-h-11 items-center gap-2 whitespace-nowrap text-[15px] font-semibold text-cream-100"
            >
              <ArrowLeft
                aria-hidden="true"
                className="size-4.5 text-amber-400 transition-transform duration-500 ease-spring group-hover:-translate-x-1"
              />
              <span className="underline decoration-night-600 underline-offset-[0.3em] group-hover:decoration-amber-400">
                Back to the room
              </span>
            </Link>
          </div>
          <ResumeLink resumeUrl={site.resumeUrl} compact />
        </nav>
      </header>

      <main id="q-content" tabIndex={-1} className="print-ink outline-none">
        {/* ---------- Intro ---------- */}
        <section aria-labelledby="q-intro-title">
          <div className="frame relative pb-(--section-y) pt-16 md:pt-24">
            <p className="label mb-8 text-mist-400 md:mb-10">
              The Midnight Study{" "}
              <span className="text-night-600" aria-hidden="true">
                /
              </span>{" "}
              Quick view
            </p>
            <TwoTone
              as="h1"
              id="q-intro-title"
              a={site.headline.statement}
              b={site.headline.followUp}
              className="max-w-[17ch] text-display-xl lg:max-w-none"
            />
            <div className="mt-10 grid gap-10 md:mt-14 lg:grid-cols-12 lg:gap-6">
              <div className="lg:col-span-6">
                <p className="max-w-[40ch] text-body-l text-mist-300">{site.subline}</p>
                <div className="mt-8 flex flex-wrap gap-4">
                  <HashLink target="q-work" className="pill pill--amber">
                    See my work
                    <ArrowDown aria-hidden="true" className="nudge nudge-down size-5" strokeWidth={2.25} />
                  </HashLink>
                  <a href={`mailto:${site.email}`} className="pill">
                    <Mail aria-hidden="true" className="size-5" strokeWidth={2} />
                    Email me
                  </a>
                </div>
              </div>
              <div className="flex items-end lg:col-span-5 lg:col-start-7 lg:-ml-24 lg:pb-1">
                <HandNote
                  tone="amber"
                  rotate={-4}
                  arrow="left"
                  arrowClassName="-left-24 top-[60%] hidden lg:block"
                >
                  The short version, for people in a hurry.
                </HandNote>
              </div>
            </div>
          </div>
        </section>

        <div className="flex flex-col gap-2 px-2 pb-2">
          {/* ---------- Statement ---------- */}
          <Panel labelledBy="q-statement-title">
            <div className="mx-auto max-w-[30ch] py-(--section-y) text-center sm:max-w-[34ch] lg:max-w-[38ch]">
              <h2 id="q-statement-title" className="label mb-8 font-mono font-medium text-mist-400">
                How I work, in one sentence
              </h2>
              <Statement parts={site.statement} />
            </div>
          </Panel>

          {/* ---------- Projects ---------- */}
          <Panel id="q-work" labelledBy="q-work-title">
            <div className="py-(--section-y)">
              <div className="grid gap-10 lg:grid-cols-12 lg:gap-6">
                <div className="lg:col-span-5">
                  <SectionNumber n={1} />
                  <TwoTone
                    id="q-work-title"
                    a="Projects."
                    b="Every piece has a story."
                    className="text-display-l"
                  />
                </div>
                <div className="lg:col-span-6 lg:col-start-7">
                  <p className="max-w-[46ch] text-body text-mist-300">
                    In the room, every project is a piece on a chessboard. The Queen is the flagship; rooks
                    are systems, knights the creative experiments, bishops the design-led builds. Each one is
                    written up like a game from an annotated chess book.
                  </p>
                  <div className="mt-10">
                    <BoardDiagram
                      board={board}
                      moves={queenMoves(projects)}
                      from={queen.meta.square as Square}
                      titles={titles}
                      number={1}
                      caption={`The position. Dots show where the Queen (${queen.meta.title}) can move; other pieces block her path.`}
                    />
                  </div>
                </div>
              </div>

              <ol className="mt-16 border-t hairline md:mt-20">
                {projects.map((p) => (
                  <ProjectRow key={p.meta.slug} project={p} />
                ))}
              </ol>
            </div>
          </Panel>

          {/* ---------- How I work ---------- */}
          <Panel id="q-how-i-work" labelledBy="q-how-i-work-title">
            <div className="py-(--section-y)">
              <div className="grid gap-10 lg:grid-cols-12 lg:gap-6">
                <div className="lg:col-span-5">
                  <SectionNumber n={2} />
                  <TwoTone
                    id="q-how-i-work-title"
                    a="How I work."
                    b="One real project, five phases."
                    className="text-display-l"
                  />
                </div>
                <div className="lg:col-span-6 lg:col-start-7 lg:self-end">
                  <p className="max-w-[46ch] text-body text-mist-300">
                    In the room this plays on the desk monitor. The project is the Queen, the visual
                    regression testing tool.
                  </p>
                  <PlaceholderTag className="mt-4">Placeholder copy</PlaceholderTag>
                </div>
              </div>

              <ol className="mt-16 border-t hairline md:mt-20">
                {howSteps.map((s, k) => (
                  <li
                    key={s.id}
                    className="grid grid-cols-[2.5rem_1fr] gap-x-3 gap-y-2 border-b hairline py-7 md:grid-cols-[3rem_minmax(0,4fr)_minmax(0,7fr)] md:gap-x-6"
                  >
                    <p className="pt-1 font-mono text-[13px] font-medium tabular-nums text-amber-400">
                      {pad2(k + 1)}
                    </p>
                    <h3 className="text-h3 font-semibold text-cream-100">
                      {s.word} <span className="font-normal italic text-mist-400">· {s.phase}</span>
                    </h3>
                    <div className="col-start-2 md:col-start-3 md:row-start-1">
                      <p className="font-semibold text-cream-100">{s.title}</p>
                      <p className="mt-1 max-w-[60ch] text-body text-mist-300">{s.text}</p>
                      {k === 0 && (
                        <ul className="mt-3 flex flex-wrap gap-2" aria-label="First ideas">
                          {howNotes.map((n) => (
                            <li
                              key={n.id}
                              className="rounded-[4px] bg-sticky px-3 py-1.5 font-hand text-[17px] text-ink-900"
                            >
                              {n.text}
                            </li>
                          ))}
                        </ul>
                      )}
                      {k === 4 && (
                        <ul
                          className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-small text-mist-300"
                          aria-label="Results"
                        >
                          {howNotes
                            .filter((n): n is (typeof howNotes)[number] & { result: string } => "result" in n)
                            .map((n) => (
                              <li key={n.id}>
                                {n.text}: <span className="font-semibold text-amber-400">{n.result}</span>
                              </li>
                            ))}
                        </ul>
                      )}
                    </div>
                  </li>
                ))}
              </ol>

              <h3 id="q-hiw-principles" className="mt-16 text-h3 font-semibold text-cream-100">
                Four rules I keep on the desk
              </h3>
              <ul
                className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4"
                aria-labelledby="q-hiw-principles"
              >
                {howPrinciples.map((p) => (
                  <li key={p.title}>
                    <PrincipleCard principle={p} />
                  </li>
                ))}
              </ul>
            </div>
          </Panel>

          {/* ---------- About ---------- */}
          <Panel id="q-about" labelledBy="q-about-title">
            <div className="py-(--section-y)">
              <div className="grid gap-10 lg:grid-cols-12 lg:gap-6">
                <div className="lg:col-span-5">
                  <SectionNumber n={3} />
                  <TwoTone
                    id="q-about-title"
                    a="About."
                    b="Chapters of a story."
                    className="text-display-l"
                  />
                </div>
                <p className="max-w-[46ch] text-body text-mist-300 lg:col-span-6 lg:col-start-7 lg:self-end">
                  In the room these are books on a shelf. Here they are, one after another, with the book I am
                  reading now.
                </p>
              </div>
              <div className="mt-16 border-t hairline md:mt-20">
                {about.map((ch) => (
                  <article
                    key={ch.meta.slug}
                    aria-labelledby={`q-ch-${ch.meta.slug}`}
                    className="grid gap-4 border-b hairline py-8 md:grid-cols-8 md:gap-5 lg:grid-cols-12 lg:gap-6 lg:py-10"
                  >
                    <p className="label pt-1.5 text-mist-400 md:col-span-1 lg:col-span-1">
                      Ch. {ch.meta.order}
                    </p>
                    <div className="md:col-span-7 lg:col-span-4">
                      <h3 id={`q-ch-${ch.meta.slug}`} className="text-h3 font-semibold text-cream-100">
                        {ch.meta.title}
                      </h3>
                      <p className="mt-2 font-display text-[1.0625rem] italic text-mist-400">
                        {ch.meta.summary}
                      </p>
                      {ch.meta.placeholder && <PlaceholderTag className="mt-4" />}
                    </div>
                    <div className="max-w-[52ch] text-body text-mist-300 md:col-span-7 md:col-start-2 lg:col-span-6 lg:col-start-7">
                      <Mdx source={ch.body} file={ch.file} />
                    </div>
                  </article>
                ))}
                {reading && (
                  <section
                    id="q-reading"
                    aria-labelledby="q-reading-title"
                    className="grid gap-4 border-b hairline py-8 md:grid-cols-8 md:gap-5 lg:grid-cols-12 lg:gap-6 lg:py-10"
                  >
                    <p className="label pt-1.5 text-amber-400 md:col-span-1 lg:col-span-1">Now</p>
                    <div className="md:col-span-7 lg:col-span-4">
                      <h3 id="q-reading-title" className="text-h3 font-semibold text-cream-100">
                        Currently reading
                      </h3>
                      {reading.placeholder && <PlaceholderTag className="mt-4" />}
                    </div>
                    <div className="max-w-[52ch] text-body text-mist-300 md:col-span-7 md:col-start-2 lg:col-span-6 lg:col-start-7">
                      <p>
                        <cite className="font-display not-italic text-cream-100">{reading.title}</cite> by{" "}
                        {reading.author}.{" "}
                        <span className="whitespace-nowrap font-mono text-[0.9em] text-mist-400">
                          p. {reading.page} of {reading.pages}
                        </span>
                      </p>
                      <p className="mt-3">{reading.note}</p>
                    </div>
                  </section>
                )}
              </div>
            </div>
          </Panel>

          {/* ---------- Skills ---------- */}
          <Panel id="q-skills" labelledBy="q-skills-title">
            <div className="py-(--section-y)">
              <div className="grid gap-10 lg:grid-cols-12 lg:gap-6">
                <div className="lg:col-span-5">
                  <SectionNumber n={4} />
                  <TwoTone
                    id="q-skills-title"
                    a="Skills."
                    b="Languages I speak."
                    className="text-display-l"
                  />
                </div>
                <div className="lg:col-span-6 lg:col-start-7 lg:self-end">
                  <p className="max-w-[46ch] text-body text-mist-300">
                    Rated like spoken languages on the CEFR scale, from A1 (beginner) to C2 (mastery), plus
                    Native. Each one lists the projects that prove it.
                  </p>
                  {skills.some((s) => s.placeholder) && (
                    <p className="mt-4 flex items-center gap-3 text-small text-mist-400">
                      <PlaceholderTag /> Levels are suggestions, still to confirm.
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-16 grid gap-x-6 gap-y-14 md:mt-20 md:grid-cols-2">
                {SKILL_GROUPS.map((group) => {
                  const list = skills.filter((s) => s.group === group);
                  if (list.length === 0) return null;
                  const gid = `q-g-${group.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
                  return (
                    <section key={group} aria-labelledby={gid}>
                      <h3
                        id={gid}
                        className="label border-b hairline pb-3 font-mono font-medium text-mist-400"
                      >
                        {group}
                      </h3>
                      <ul>
                        {list.map((skill) => {
                          const proof = projectsUsingSkill(skill, projects);
                          return (
                            <li key={skill.name} className="border-b hairline py-5">
                              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
                                <p className="font-display text-h3 font-semibold text-cream-100">
                                  {skill.name}
                                  <span className="ml-3 font-sans text-small font-medium text-mist-400">
                                    {LEVEL_WORDS[skill.level]}
                                  </span>
                                </p>
                                <LevelBar level={skill.level} />
                              </div>
                              <p className="mt-2 text-small text-mist-400">
                                {proof.length === 0 ? (
                                  <>No project on the board uses it yet.</>
                                ) : (
                                  <>
                                    <span className="label mr-2 text-[12px]">Proof</span>
                                    {proof.map((p, i) => (
                                      <span key={p.meta.slug}>
                                        {i > 0 && ", "}
                                        <HashLink target={projectId(p)} className="link-night">
                                          {p.meta.title}
                                        </HashLink>
                                      </span>
                                    ))}
                                  </>
                                )}
                              </p>
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                  );
                })}
              </div>
            </div>
          </Panel>

          {/* ---------- Contact ---------- */}
          <Panel id="q-contact" labelledBy="q-contact-title">
            <div className="py-(--section-y)">
              <div className="grid gap-10 lg:grid-cols-12 lg:gap-6">
                <div className="lg:col-span-5">
                  <SectionNumber n={5} />
                  <TwoTone id="q-contact-title" a="Your move." className="text-display-l" />
                </div>
                <div className="lg:col-span-6 lg:col-start-7 lg:self-end">
                  <p className="max-w-[46ch] text-body text-mist-300">
                    A project, a role, or a question about the cat? Send a note and tell me what you need.
                  </p>
                  <a href={`mailto:${site.email}`} className="pill pill--amber mt-8 h-14">
                    Offer a draw (let&rsquo;s collaborate)
                    <ArrowUpRight aria-hidden="true" className="nudge size-5" strokeWidth={2.25} />
                  </a>
                </div>
              </div>

              <ul className="mt-16 border-t hairline md:mt-20">
                <ContactRow
                  label="Email"
                  value={site.email}
                  href={`mailto:${site.email}`}
                  icon={<Mail aria-hidden="true" className="size-5" />}
                  placeholder={site.placeholder.email}
                />
                <ContactRow
                  label="GitHub"
                  value={site.github.replace(/^https:\/\//, "")}
                  href={site.github}
                  icon={<ArrowUpRight aria-hidden="true" className="size-5" />}
                />
                <ContactRow
                  label="LinkedIn"
                  value={
                    site.linkedin
                      ? site.linkedin.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, "")
                      : "Coming soon"
                  }
                  href={site.linkedin ?? undefined}
                  icon={<ArrowUpRight aria-hidden="true" className="size-5" />}
                  placeholder={!site.linkedin}
                />
                {site.leetcode && (
                  <ContactRow
                    label="LeetCode"
                    value={site.leetcode.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, "")}
                    href={site.leetcode}
                    icon={<ArrowUpRight aria-hidden="true" className="size-5" />}
                  />
                )}
                <ContactRow
                  label="Résumé"
                  value={site.resumeUrl ? "PDF" : "PDF · coming soon"}
                  href={site.resumeUrl ?? undefined}
                  icon={<FileText aria-hidden="true" className="size-5" />}
                  placeholder={site.placeholder.resume}
                />
              </ul>
            </div>
          </Panel>
        </div>
      </main>

      {/* ---------- Footer ---------- */}
      <footer className="frame no-print">
        <div className="flex flex-col gap-6 py-10 md:flex-row md:items-center md:justify-between">
          <p className="label text-mist-400">
            © {year} {site.name} <span aria-hidden="true">·</span> The Midnight Study
          </p>
          <p className="font-hand text-hand text-cream-100" style={{ rotate: "-2deg" }}>
            Mero says goodnight.
          </p>
          <HashLink
            target="q-content"
            className="group inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold text-cream-100"
          >
            <span className="underline decoration-night-600 underline-offset-[0.3em] group-hover:decoration-amber-400">
              Back to top
            </span>
            <ArrowUp
              aria-hidden="true"
              className="size-4.5 text-amber-400 transition-transform duration-500 ease-spring group-hover:-translate-y-1"
            />
          </HashLink>
        </div>
      </footer>
    </div>
  );
}

/* ---------------------------------------------------------------------------
   Page parts
   ------------------------------------------------------------------------ */

/** Rounded inset panel (§4.2): night-800, radius 20, 8px from the viewport. */
function Panel({ id, labelledBy, children }: { id?: string; labelledBy: string; children: React.ReactNode }) {
  return (
    <section
      id={id}
      tabIndex={-1}
      aria-labelledby={labelledBy}
      className="scroll-mt-2 rounded-panel bg-night-800 outline-none"
    >
      <div className="frame">{children}</div>
    </section>
  );
}

function SectionNumber({ n }: { n: number }) {
  return (
    <p className="label mb-6 flex items-center gap-3 text-mist-400" aria-hidden="true">
      <span className="text-amber-400">{pad2(n)}</span>
      <span className="h-px w-10 bg-night-600" />
    </p>
  );
}

function ProjectRow({ project: p }: { project: Project }) {
  const info = PIECE_INFO[p.meta.piece];
  const m = p.meta;
  return (
    <li
      id={projectId(p)}
      tabIndex={-1}
      className="outline-none grid scroll-mt-6 grid-cols-[2.5rem_1fr] gap-x-3 gap-y-4 border-b hairline py-7 md:grid-cols-[3rem_1fr_auto] md:gap-x-5 lg:grid-cols-[3rem_minmax(0,4fr)_minmax(0,5fr)_auto] lg:gap-x-6 lg:py-8"
    >
      <p className="pt-1.5 font-mono text-[13px] font-medium tabular-nums text-mist-400">
        <span className="sr-only">Game </span>
        {pad2(m.gameNo)}
      </p>

      <div className="min-w-0">
        <h3 className="text-h3 font-semibold text-cream-100">{m.title}</h3>
        <p className="mt-1 font-display text-[1.0625rem] italic text-mist-400">{m.opening}</p>
        {m.placeholder && <PlaceholderTag className="mt-3" />}
      </div>

      <div className="col-start-2 min-w-0 md:col-span-2 lg:col-span-1 lg:col-start-3 lg:row-start-1">
        <p className="max-w-[52ch] text-body text-mist-300">{m.summary}</p>
        <p className="mt-3 font-mono text-[13px] leading-relaxed text-mist-400">
          <span className="sr-only">Stack: </span>
          {m.stack.join(" · ")}
        </p>
        <p className="mt-1 text-small text-mist-400">
          {m.role}, {m.year}
        </p>
      </div>

      <div className="col-start-2 flex flex-wrap items-center gap-3 md:col-start-3 md:row-start-1 md:flex-col md:items-end md:gap-3 lg:col-start-4">
        <span className="inline-flex items-center gap-2 text-cream-100">
          <PieceIcon type={m.piece} size={22} />
          <span className="label text-[12px] text-mist-300">
            {info.name} <span aria-hidden="true">·</span> {m.square}
          </span>
        </span>
        <ResultChip result={m.result} />
        {m.caseStudy ? (
          <Link
            href={`/work/${m.slug}`}
            className="link-night inline-flex min-h-11 items-center gap-1.5 text-[15px] font-semibold"
          >
            Read the game<span className="sr-only">: {m.title}</span>
            <ArrowRight aria-hidden="true" className="size-4" strokeWidth={2.25} />
          </Link>
        ) : (
          <span className="text-small text-mist-400">Case study coming soon</span>
        )}
      </div>
    </li>
  );
}

function ContactRow({
  label,
  value,
  href,
  icon,
  placeholder,
}: {
  label: string;
  value: string;
  href?: string;
  icon: React.ReactNode;
  placeholder?: boolean;
}) {
  const inner = (
    <>
      <span className="label text-mist-400">{label}</span>
      <span className="flex min-w-0 flex-wrap items-center gap-3">
        <span className={`break-all text-body sm:text-body-l ${href ? "text-cream-100" : "text-mist-400"}`}>
          {value}
        </span>
        {placeholder && <PlaceholderTag />}
      </span>
      <span className={`nudge justify-self-end ${href ? "text-amber-400" : "text-night-600"}`}>{icon}</span>
    </>
  );
  const grid =
    "grid min-h-18 grid-cols-[5rem_1fr_auto] items-center gap-x-4 px-2 py-4 md:grid-cols-[3rem_minmax(0,4fr)_minmax(0,5fr)_auto] md:gap-x-6";
  return (
    <li className="border-b hairline">
      {href ? (
        <a
          href={href}
          className={`link-row -mx-2 rounded-[10px] ${grid} md:[&>*:first-child]:col-span-2`}
          {...(href.startsWith("http") ? { rel: "me noopener", target: "_blank" } : {})}
        >
          {inner}
          {href.startsWith("http") && <span className="sr-only"> (opens in a new tab)</span>}
        </a>
      ) : (
        <div className={`-mx-2 ${grid} md:[&>*:first-child]:col-span-2`}>{inner}</div>
      )}
    </li>
  );
}

function ResumeLink({ resumeUrl, compact }: { resumeUrl: string | null; compact?: boolean }) {
  if (resumeUrl) {
    return (
      <a
        href={resumeUrl}
        className="link-night inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold"
      >
        <FileText aria-hidden="true" className="size-4.5" />
        Résumé (PDF)
      </a>
    );
  }
  return (
    <span className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap text-[15px] font-semibold text-mist-400">
      <FileText aria-hidden="true" className="size-4.5" />
      Résumé{compact ? "" : " (PDF)"}{" "}
      <span className="font-normal">
        · <span className={compact ? "max-sm:hidden" : ""}>coming </span>soon
      </span>
    </span>
  );
}
