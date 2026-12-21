import Image from "next/image";
import { compileMDX } from "next-mdx-remote/rsc";
import type { ComponentProps, CSSProperties, ReactNode } from "react";
import { BoardDiagram } from "@/components/chess/BoardDiagram";
import { Board, parsePosition, type Square } from "@/lib/chess";
import {
  figureProps,
  MARKS,
  mdxError,
  moveProps,
  outcomeProps,
  type Mark,
  type MoveProps,
} from "@/lib/content/casestudy";
import type { GameIds } from "@/lib/content/game-ids";
import { Typeset, typesetTotal } from "./Typeset";

type MDXComponents = NonNullable<Parameters<typeof compileMDX>[0]["components"]>;

/**
 * The chess-book body (DESIGN.md §5.9): MDX rendered on the server with the
 * book components. Props were already checked by lintCaseStudy when the content
 * loaded (the build fails with file + line); here they are parsed again so a
 * bad prop can never render half a page.
 */

/**
 * A move's diagram (§5.9.7): the position with one arrow from the piece to where it
 * goes (`to`) and a ring on the target; without `to` (a final position), just the
 * outlined piece. No dot clouds in the book: one idea per diagram.
 */
export function MoveDiagram({ p, ids, hidden = false }: { p: MoveProps; ids: GameIds; hidden?: boolean }) {
  const board = Board.from(parsePosition(p.position));
  const from = p.from as Square | undefined;
  return (
    <BoardDiagram
      board={board}
      from={from}
      to={p.to as Square | undefined}
      number={Number(p.n)}
      caption={p.caption}
      tone="paper"
      hidden={hidden}
      idPrefix={ids.diagram(Number(p.n), hidden)}
    />
  );
}

/** A move (§5.9.5, §5.9.7): numbered heading + mark, its diagram, then the prose. */
function Move({ children, ids, ...rest }: { children?: ReactNode; ids: GameIds; [prop: string]: unknown }) {
  const p = moveProps.parse(rest);
  const n = Number(p.n);
  const mark = p.mark ? MARKS[p.mark as Mark] : null;
  return (
    <section className="move" aria-labelledby={ids.move(n)} data-move={n}>
      <h2 id={ids.move(n)} className="move__title">
        <span className="move__n">{n}.</span> <Typeset text={p.title} />
        {mark && (
          <>
            {" "}
            <span
              className={`move__mark mark--${mark.kind}`}
              style={{ "--after": `${typesetTotal(p.title)}ms` } as CSSProperties}
            >
              <span aria-hidden="true">{p.mark}</span>
              <span className="sr-only">({mark.words})</span>
            </span>
          </>
        )}
      </h2>
      {/* in the reading order for screen readers; on desktop the pinned column
          (DiagramRail) shows it instead */}
      <div className="move__diagram">
        <MoveDiagram p={p} ids={ids} />
      </div>
      <div className="move__prose">{children}</div>
    </section>
  );
}

/** §5.9.10: handwritten margin note. A span (it may sit inside a paragraph), shown as a block. */
function Note({ children }: { children?: ReactNode }) {
  return (
    <span className="note" role="note">
      <svg
        className="note__arrow"
        viewBox="0 0 40 24"
        width="40"
        height="24"
        aria-hidden="true"
        focusable="false"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 4c2 10 12 15 30 14" />
        <path d="M27 12l7 6-8 4" />
      </svg>
      <span className="note__text">{children}</span>
    </span>
  );
}

/** §5.9.6: after every ? and ?! move. */
function Lesson({ children }: { children?: ReactNode }) {
  return (
    <div className="lesson">
      <p className="lesson__label">Lesson</p>
      <div className="lesson__body">{children}</div>
    </div>
  );
}

/** §5.9.12: the result numbers. */
function FinalPosition({ children, ids }: { children?: ReactNode; ids: GameIds }) {
  return (
    <section className="final" aria-labelledby={ids.final}>
      <h2 id={ids.final} className="final__title">
        <Typeset text="Final position" />
      </h2>
      <ul className="final__grid">{children}</ul>
    </section>
  );
}

function Outcome(raw: Record<string, string>) {
  const p = outcomeProps.parse(raw);
  return (
    <li className="outcome">
      <p className="outcome__request">{p.request}</p>
      <p className="outcome__result">{p.result}</p>
    </li>
  );
}

function Differently({ children, ids }: { children?: ReactNode; ids: GameIds }) {
  return (
    <section className="differently" aria-labelledby={ids.differently}>
      <h3 id={ids.differently} className="differently__title">
        What I’d play differently
      </h3>
      {children}
    </section>
  );
}

/**
 * One screenshot (§5.9.8 diagram treatment): a thin ink frame on a cream mat,
 * a small italic caption below. Explicit width/height reserve the space (no
 * jump); it fills the text column and loads lazily (below the fold).
 */
function Figure(raw: Record<string, string>) {
  const p = figureProps.parse(raw);
  return (
    <figure className="figure">
      <div className="figure__frame">
        <Image
          className="figure__img"
          src={p.src}
          alt={p.alt}
          width={Number(p.width)}
          height={Number(p.height)}
          sizes="(min-width: 48rem) 680px, calc(100vw - 48px)"
          loading="lazy"
        />
      </div>
      {p.caption && <figcaption className="figure__caption">{p.caption}</figcaption>}
    </figure>
  );
}

/**
 * The book components for one game. The components with ids get the page's
 * slug-scoped ids (see gameIds) bound in, so two games kept mounted by Activity
 * never share an id.
 */
function bookComponents(ids: GameIds): MDXComponents {
  return {
    Move: (p: Record<string, string> & { children?: ReactNode }) => <Move {...p} ids={ids} />,
    Note,
    Lesson,
    FinalPosition: (p: { children?: ReactNode }) => <FinalPosition {...p} ids={ids} />,
    Outcome,
    Differently: (p: { children?: ReactNode }) => <Differently {...p} ids={ids} />,
    Figure,
    a: (props: ComponentProps<"a">) => <a className="book-link" {...props} />,
  } as unknown as MDXComponents;
}

/** Compile + render a case-study body. A compile error names the content file. */
export async function BookMdx({ source, file, ids }: { source: string; file: string; ids: GameIds }) {
  try {
    const { content } = await compileMDX({ source, components: bookComponents(ids) });
    return content;
  } catch (err) {
    throw mdxError(file, err);
  }
}
