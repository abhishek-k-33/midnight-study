import { z } from "zod";
import { createProcessor } from "@mdx-js/mdx";
import { Board, legalMoves } from "@/lib/chess/board";
import { parsePosition } from "@/lib/chess/notation";
import { isSquare } from "@/lib/chess/squares";
import type { Square } from "@/lib/chess/types";

/**
 * The chess-book case-study body (DESIGN.md §5.9), written in MDX with a few
 * components. Props are quoted strings only: next-mdx-remote blocks JS
 * expressions (`n={1}`), so the schemas below read strings.
 *
 *   <Move n="1" mark="!" title="…" position="Qd1 Ra1 e4" from="d1" to="d4" caption="…">
 *     prose… <Note>margin note</Note> <Lesson>needed for ? and ?!</Lesson>
 *   </Move>
 *   <FinalPosition>
 *     <Outcome request="…" result="…" />
 *   </FinalPosition>
 *   <Differently> - list </Differently>
 *   <Figure src="/work/<slug>/shot.png" alt="…" width="1200" height="800" caption="…" />
 *     (one screenshot, on its own line: inside a <Move> or at the top level)
 *
 * `lintCaseStudy` checks a body before it is rendered, so a mistake fails the
 * build with the file name and a plain-words reason (validation stays strict).
 */

/** Annotation marks (§5.9.5): colour by kind + words for screen readers. */
export const MARKS = {
  "!!": { kind: "good", words: "brilliant move" },
  "!": { kind: "good", words: "good move" },
  "!?": { kind: "idea", words: "interesting move" },
  "?!": { kind: "bad", words: "dubious move" },
  "?": { kind: "bad", words: "mistake" },
} as const;
export type Mark = keyof typeof MARKS;
const MARK_KEYS = Object.keys(MARKS) as [Mark, ...Mark[]];

/** Marks that must be followed by a Lesson box (§5.9.6). */
export const NEEDS_LESSON: readonly Mark[] = ["?", "?!"];

const text = (max: number) => z.string().trim().min(1).max(max);

export const moveProps = z.strictObject({
  n: z.string().regex(/^[1-9]\d?$/, 'must be a move number like "3"'),
  title: text(90),
  mark: z.enum(MARK_KEYS).optional(),
  position: z.string().superRefine((v, ctx) => {
    try {
      parsePosition(v);
    } catch (err) {
      ctx.addIssue({ code: "custom", message: (err as Error).message });
    }
  }),
  /** The piece the move is about (outlined). */
  from: z.string().refine(isSquare, 'must be a board square like "d1"').optional(),
  /** Where it goes: the diagram draws an arrow from → to (§5.9.4). */
  to: z.string().refine(isSquare, 'must be a board square like "d4"').optional(),
  caption: text(180),
});
export type MoveProps = z.infer<typeof moveProps>;

export const outcomeProps = z.strictObject({
  /** The original request, in the client's words. */
  request: text(120),
  /** The result number, e.g. "0 in 3 months". */
  result: text(40),
});
export type OutcomeProps = z.infer<typeof outcomeProps>;

/** Pixel size of a screenshot, as a quoted whole number ("1200"). */
const pixels = z.string().regex(/^[1-9]\d{0,3}$/, 'must be a size in pixels like "1200" (1 to 9999)');

export const figureProps = z.strictObject({
  /** A file in public/, under /work/<slug>/ (e.g. "/work/visual-ci/what-changed.png"). */
  src: z
    .string()
    .regex(
      /^\/work\/[a-z0-9-]+\/[\w.-]+\.(png|jpe?g|webp|avif)$/,
      'must be a picture under /work/<slug>/, like "/work/visual-ci/shot.png" (png, jpg, webp or avif)',
    )
    .refine((v) => !v.includes(".."), 'must not contain ".."'),
  /** What the screenshot shows, for people who cannot see it. Required. */
  alt: text(250),
  /** The file's real size, so the page saves the space and does not jump. */
  width: pixels,
  height: pixels,
  caption: text(180).optional(),
});
export type FigureProps = z.infer<typeof figureProps>;

const noProps = z.strictObject({});

/** Every component a case study may use, with its props schema. */
export const BOOK_TAGS = {
  Move: moveProps,
  Note: noProps,
  Lesson: noProps,
  FinalPosition: noProps,
  Outcome: outcomeProps,
  Differently: noProps,
  Figure: figureProps,
} as const;
type Tag = keyof typeof BOOK_TAGS;

/** The little of mdast + mdast-util-mdx-jsx the lint reads (the types are not direct deps). */
interface MdNode {
  type: string;
  name?: string | null;
  attributes?: { type: string; name?: string; value?: unknown }[];
  children?: MdNode[];
  position?: { start: { line: number } };
}

const JSX = new Set(["mdxJsxFlowElement", "mdxJsxTextElement"]);

/** Where each component may sit: its allowed parents ("root" = top level of the body). */
const PARENT: Record<Tag, readonly [Tag | "root", ...(Tag | "root")[]]> = {
  Move: ["root"],
  Note: ["Move"],
  Lesson: ["Move"],
  FinalPosition: ["root"],
  Outcome: ["FinalPosition"],
  Differently: ["root"],
  Figure: ["Move", "root"],
};
/** Components that take no content (props only, self-closing). */
const EMPTY: readonly Tag[] = ["Figure"];
/** Components that must stand on their own line (a block, never inside a sentence). */
const BLOCK: readonly Tag[] = ["Figure"];
/** Components that may appear at most once. */
const ONCE: readonly Tag[] = ["FinalPosition", "Differently"];

/** Parse with the same MDX parser the renderer uses (fenced/inline code, comments and
 * quoted ">" are handled by the grammar, not by regexes). */
let parser: ReturnType<typeof createProcessor> | undefined;
function parse(body: string): MdNode {
  parser ??= createProcessor({ format: "mdx" });
  return parser.parse(body) as unknown as MdNode;
}

/**
 * Check a case-study body. Returns problems as "line N: …" strings (empty =
 * fine); the caller prefixes the file name. `firstLine` is the file line the
 * body starts on (after the frontmatter), so the numbers match the editor.
 */
export function lintCaseStudy(body: string, firstLine = 1): string[] {
  const problems: string[] = [];
  const lineOf = (n: MdNode) => (n.position?.start.line ?? 1) + firstLine - 1;

  let tree: MdNode;
  try {
    tree = parse(body);
  } catch (err) {
    const e = err as { line?: number; reason?: string; message?: string };
    const where = e.line ? `line ${e.line + firstLine - 1}: ` : "";
    return [`${where}MDX could not be parsed: ${e.reason ?? e.message}`];
  }

  let expectedN = 1;
  let moves = 0;
  let outcomes = 0;
  const seen = new Map<Tag, number>();

  const visit = (node: MdNode, parent: Tag | "root", move: { lesson: boolean } | null) => {
    for (const child of node.children ?? []) {
      if (!JSX.has(child.type)) {
        visit(child, parent, move);
        continue;
      }
      const name = child.name ?? "";
      const line = lineOf(child);
      const at = `line ${line}: <${name || "fragment"}>`;
      if (!(name in BOOK_TAGS)) {
        problems.push(`${at} is not a case-study component (use ${Object.keys(BOOK_TAGS).join(", ")})`);
        visit(child, parent, move);
        continue;
      }
      const tag = name as Tag;
      seen.set(tag, (seen.get(tag) ?? 0) + 1);
      if (ONCE.includes(tag) && seen.get(tag) === 2) problems.push(`${at} may only be used once`);
      const allowed = PARENT[tag];
      if (!allowed.includes(parent)) {
        const where = allowed.map((a) => (a === "root" ? "at the top level" : `inside a <${a}>`));
        const not = parent === "root" ? "" : `, not inside <${parent}>`;
        problems.push(
          allowed.length === 1 && allowed[0] === "root"
            ? `${at} must be at the top level, not inside <${parent}>`
            : allowed.length === 1
              ? `${at} must be inside a <${allowed[0]}>${parent === "root" ? "" : `, not <${parent}>`}`
              : `${at} must be ${where.join(" or ")}${not}`,
        );
      }
      if (BLOCK.includes(tag) && child.type !== "mdxJsxFlowElement") {
        problems.push(`${at} must be on its own line, with a blank line before and after it`);
      }
      if (EMPTY.includes(tag) && (child.children?.length ?? 0) > 0) {
        problems.push(`${at} takes no content: close it with "/>"`);
      }

      const props: Record<string, string> = {};
      for (const a of child.attributes ?? []) {
        if (a.type !== "mdxJsxAttribute" || !a.name) {
          problems.push(`${at} {…} props are not allowed (use name="…")`);
        } else if (typeof a.value === "string") {
          props[a.name] = a.value;
        } else if (a.value == null) {
          problems.push(`${at} ${a.name}: needs a value, like ${a.name}="…"`);
        } else {
          problems.push(`${at} ${a.name}: use a quoted string, like ${a.name}="…" ({…} is not allowed)`);
        }
      }
      const parsed = BOOK_TAGS[tag].safeParse(props);
      if (!parsed.success) {
        for (const i of parsed.error.issues) {
          problems.push(`${at} ${i.path.length ? i.path.join(".") + ": " : ""}${i.message}`);
        }
      }

      if (tag === "Move") {
        moves++;
        const p = props;
        if (p.n !== undefined && Number(p.n) !== expectedN) {
          problems.push(`${at} n="${p.n}": moves must be numbered 1, 2, 3… (expected ${expectedN})`);
        }
        expectedN = Number(p.n) + 1 || expectedN + 1;
        if (parsed.success) problems.push(...squareProblems(at, parsed.data as MoveProps));
        const own = { lesson: false };
        visit(child, "Move", own);
        if (p.mark && (NEEDS_LESSON as string[]).includes(p.mark) && !own.lesson) {
          problems.push(`${at} is marked "${p.mark}" and needs a <Lesson> box inside it`);
        }
        continue;
      }
      if (tag === "Lesson" && move) move.lesson = true;
      if (tag === "Outcome") outcomes++;
      visit(child, tag, move);
    }
  };
  visit(tree, "root", null);

  if (moves === 0) problems.push("a case study needs at least one <Move>");
  if (!seen.has("FinalPosition"))
    problems.push("a case study needs a <FinalPosition> with the result numbers");
  else if (outcomes === 0) problems.push("<FinalPosition> needs at least one <Outcome request=… result=…/>");
  return problems;
}

/**
 * The moves of a case-study body, in order (props only), for the pinned diagram
 * column on desktop. Assumes the body passed lintCaseStudy.
 */
export function caseStudyMoves(body: string): MoveProps[] {
  const out: MoveProps[] = [];
  const walk = (n: MdNode) => {
    for (const c of n.children ?? []) {
      if (JSX.has(c.type) && c.name === "Move") {
        const props = Object.fromEntries(
          (c.attributes ?? []).filter((a) => typeof a.value === "string").map((a) => [a.name, a.value]),
        );
        out.push(moveProps.parse(props));
      } else walk(c);
    }
  };
  walk(parse(body));
  return out;
}

/** `from` must hold a piece; `to` must be a square that piece can reach. */
function squareProblems(at: string, p: MoveProps): string[] {
  if (!p.from) return p.to ? [`${at} to="${p.to}": needs from="…" (the piece that moves)`] : [];
  const pieces = parsePosition(p.position);
  if (!pieces.some((x) => x.square === p.from)) {
    return [`${at} from="${p.from}": there is no piece on ${p.from} in the position`];
  }
  if (p.to && !legalMoves(Board.from(pieces), p.from as Square).includes(p.to as Square)) {
    return [`${at} to="${p.to}": the piece on ${p.from} cannot move there`];
  }
  return [];
}

/**
 * Wrap an MDX compile error so it names the content file (M0 deferred item).
 * Only compile errors pass through here: an error thrown while a component
 * renders surfaces from React without the file name. That is acceptable because
 * every component's props are checked by lintCaseStudy when the content loads
 * (the build fails first, with file and line), and the components parse them
 * again before rendering.
 */
export function mdxError(file: string, err: unknown): Error {
  const msg = err instanceof Error ? err.message : String(err);
  const e = new Error(`${file}: MDX could not be compiled: ${msg}`);
  e.name = "ContentError";
  return e;
}
