import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "@/components/icons";
import { plainStatus, plainSummary, type Cover, type Project } from "@/lib/content";
import { cardLinks, type CardLink } from "@/lib/home/view";
import { ProjectPlate } from "./Plates";

const STATUS = {
  Released: "good",
  Live: "good",
  Finished: "done",
  Archived: "done",
  "In progress": "wip",
} as const satisfies Record<ReturnType<typeof plainStatus>, string>;

/** A paper card: picture or plate, then what it is, my part, the tools and the links (SPEC §4.4). */
export function ProjectCard({ project: p, n, wide }: { project: Project; n: number; wide: boolean }) {
  const m = p.meta;
  const status = plainStatus(p);
  const { main, more } = cardLinks(p);
  return (
    <li
      id={`q-project-${m.slug}`}
      tabIndex={-1}
      className={`home-card ${wide ? "home-card--wide" : ""}`}
      data-status={STATUS[status]}
    >
      {m.cover ? <Shot cover={m.cover} /> : m.plate && <ProjectPlate plate={m.plate} />}
      <div className="home-card__body">
        <div className="home-card__top">
          <p className="home-card__n">
            <span className="sr-only">Project </span>
            {String(n).padStart(2, "0")}
          </p>
          <p className="home-status">
            <span className="sr-only">Status: </span>
            {status}
          </p>
        </div>
        <h3 className="home-card__title">{m.title}</h3>
        <p className="home-card__what">{plainSummary(p)}</p>
        <dl className="home-card__facts">
          <dt>My role</dt>
          <dd>
            {m.role} · {m.year}
          </dd>
          <dt>Built with</dt>
          <dd>
            <ul className="home-tags" role="list">
              {m.stack.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </dd>
        </dl>
        <div className="home-card__links">
          {main && <Action link={main} title={m.title} main />}
          {more.map((l) => (
            <Action key={l.label} link={l} title={m.title} />
          ))}
          {!m.caseStudy && <span className="home-card__soon">Case study coming soon</span>}
        </div>
      </div>
    </li>
  );
}

function Action({ link, title, main = false }: { link: CardLink; title: string; main?: boolean }) {
  const className = main ? "home-card__main" : "home-card__link";
  const Icon = link.external ? ArrowUpRight : ArrowRight;
  const inner = (
    <>
      {link.label}
      <span className="sr-only">
        : {title}
        {link.external && " (opens in a new tab)"}
      </span>
      <Icon className="size-4.5" />
    </>
  );
  return link.external ? (
    <a href={link.href} className={className} target="_blank" rel="noopener">
      {inner}
    </a>
  ) : (
    <Link href={link.href} className={className}>
      {inner}
    </Link>
  );
}

/** A real screenshot in a paper browser frame; the 16:9 crop keeps the top of the page. */
function Shot({ cover: c }: { cover: Cover }) {
  return (
    <figure className="home-shot">
      <div className="home-shot__bar" aria-hidden="true">
        <i />
        <i />
        <i />
        <span>{c.label}</span>
      </div>
      <Image
        src={c.src}
        alt={c.alt}
        width={c.width}
        height={c.height}
        sizes="(min-width: 1440px) 760px, (min-width: 1024px) 55vw, calc(100vw - 64px)"
        className="home-shot__img"
      />
      <figcaption>{c.caption}</figcaption>
    </figure>
  );
}
