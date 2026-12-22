"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ArrowRight } from "@/components/icons";
import { useMotion } from "@/components/motion/MotionProvider";
import { pickTarget, ring, stepSquare, type GridKey } from "@/lib/chess/notation";
import { squareColour, toCoord } from "@/lib/chess/squares";
import { FILES, type PieceType, type Square } from "@/lib/chess/types";
import { glideEnd } from "@/lib/motion/glide";
import { headerClearance } from "@/lib/room/clearance";
import { holdTrips, NAV_EVENT } from "@/lib/room/trip";
import { HEADER_PX } from "@/lib/room/world";
import {
  entryKey,
  flipOut,
  backVeil,
  dropVeil,
  landVeil,
  markOpened,
  clearReturn,
  findReturn,
  forgetOpened,
  saveReturn,
  type BookHead,
} from "./flip";
import { BoardFrameArt } from "./BoardFrameArt";
import { PieceIcon } from "./PieceIcon";

export interface BoardPiece extends BookHead {
  slug: string;
  type: PieceType;
  square: Square;
  /** label pill: mono role in plain words, e.g. "FLAGSHIP PROJECT" */
  role: string;
  /** screen-reader name (boardLabel) */
  label: string;
  /** has a case study (otherwise "Coming soon", not clickable) */
  open: boolean;
  /** legal target squares (lib/chess, computed on the server) */
  moves: Square[];
}

const RANKS_DOWN = [8, 7, 6, 5, 4, 3, 2, 1] as const;
const GRID_KEYS = new Set<string>(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"]);
const SETTLE = "cubic-bezier(0.2, 0.8, 0.2, 1)";
/** The room's layout depends on the viewport and reduced motion only (lib/motion/modes.ts). */
const layoutKey = () =>
  `${window.innerWidth}x${window.innerHeight}:${window.matchMedia("(prefers-reduced-motion: reduce)").matches}`;

/**
 * The project chessboard (DESIGN.md §5.8, §8.5). An ARIA grid of 64 cells with a
 * roving tabindex: Tab lands on the Queen's square, arrows move between squares,
 * Enter / Space on a piece selects it and shows its move dots (first) and opens
 * its case study (second), Enter on a dot opens it with that move, Escape clears.
 * Everything read out or shown is plain words: no piece names, squares or
 * move counts (the board and its dots are pictures).
 * Mouse: hover shows the moves + label, click opens. Touch: first tap shows,
 * second tap (or the "Open case study" pill) opens.
 *
 * Opening plays the move (450ms hop), then the board flips into the chess-book
 * page (flip.ts). Reduced motion: straight to the page (it fades in, 200ms).
 * Coming back (Back, or "Back to projects") restores the scroll at the board
 * and focus on the piece; a veil from "Back to projects" flips back in.
 */
export function ChessBoard({ pieces }: { pieces: BoardPiece[] }) {
  const router = useRouter();
  const { mode, lenis } = useMotion();
  const bySquare = useMemo(() => new Map(pieces.map((p) => [p.square, p])), [pieces]);
  const queen = pieces.find((p) => p.type === "queen") ?? pieces[0];

  const [cursor, setCursor] = useState<Square>(queen?.square ?? "d1");
  const [selected, setSelected] = useState<Square | null>(null);
  const [hover, setHover] = useState<Square | null>(null);
  const [busy, setBusy] = useState(false);
  const [say, setSay] = useState("");
  const [canHover, setCanHover] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const on = () => setCanHover(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const grid = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const cells = useRef(new Map<Square, HTMLDivElement>());
  const pointer = useRef<string>("mouse");
  const wantFocus = useRef(false);
  const root = useRef<HTMLDivElement>(null);
  /** when the last case study was opened (first click wins; reset when the room shows again) */
  const openedAt = useRef(0);

  const active = hover ?? selected;
  const activePiece = active ? bySquare.get(active) : undefined;
  const targets = useMemo(() => new Set(activePiece?.open ? activePiece.moves : []), [activePiece]);

  // fetch a game as soon as its piece is pointed at or focused, so the turn lands on
  // a ready page (the hop and the turn give it ~1.2s more)
  const warm = (sq: Square) => {
    const p = bySquare.get(sq);
    if (p?.open) router.prefetch(`/work/${p.slug}`);
  };

  // touch: a tap anywhere outside the board (and its label / Open button) clears the selection
  useEffect(() => {
    if (!selected) return;
    const onDown = (e: PointerEvent) => {
      if (busy || root.current?.contains(e.target as Node)) return;
      setSelected(null);
      setSay("");
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [selected, busy]);

  // keyboard focus follows the cursor (only when the board has focus)
  useEffect(() => {
    if (!wantFocus.current) return;
    wantFocus.current = false;
    cells.current.get(cursor)?.focus({ preventScroll: true });
  }, [cursor]);

  // Lenis arrives after mount (and again after a hidden page is shown): read it
  // through a ref so the restore below is not re-run (and cancelled) by it.
  const lenisRef = useRef(lenis);
  useEffect(() => {
    lenisRef.current = lenis;
  }, [lenis]);

  /* ---------- coming back from a case study (Back, Forward-then-Back, the pill) ---------- */
  useEffect(() => {
    openedAt.current = 0;
    const ret = findReturn();
    // whatever happened before, the board is at rest again (a piece moved for the flip)
    if (frame.current) frame.current.style.opacity = "";
    frame.current?.querySelectorAll<HTMLElement>(".cboard__piece").forEach((el) => {
      el.getAnimations().forEach((a) => a.cancel());
      el.style.transform = "";
    });
    if (!ret) {
      // nowhere to land (expired, another entry): never leave the page covered
      dropVeil(backVeil(), 120);
      return;
    }
    const work = document.getElementById("work");
    const sq = ret.square as Square;
    const size = layoutKey();
    let raf = 0;
    let tries = 0;
    holdTrips(true);
    const restore = () => {
      if (work) {
        const top = work.getBoundingClientRect().top + window.scrollY;
        // same layout: exactly where the visitor was; otherwise the top of the scene
        const margin = headerClearance(work);
        const y = ret.size === size ? top + ret.offset : top - margin;
        const l = lenisRef.current;
        if (l) l.scrollTo(y, { immediate: true, force: true });
        else window.scrollTo({ top: y, behavior: "instant" });
      }
      // the router may still restore its own position a frame later: hold ours for a few frames
      if (++tries < 4) raf = requestAnimationFrame(restore);
      else {
        clearReturn();
        setCursor(sq);
        const cell = cells.current.get(sq);
        cell?.focus({ preventScroll: true });
        // another layout (resized across modes): the scene top was a guess, so make
        // sure the focused square is on screen (below the header)
        if (cell && ret.size !== size) {
          const r = cell.getBoundingClientRect();
          if (r.top < HEADER_PX || r.bottom > window.innerHeight) {
            const y = window.scrollY + r.top - Math.max(HEADER_PX, (window.innerHeight - r.height) / 2);
            const l = lenisRef.current;
            if (l) l.scrollTo(y, { immediate: true, force: true });
            else window.scrollTo({ top: y, behavior: "instant" });
          }
        }
        const release = () => holdTrips(false);
        if (frame.current) void landVeil(frame.current).then(release, release);
        else release();
      }
    };
    raf = requestAnimationFrame(restore);
    return () => {
      cancelAnimationFrame(raf);
      holdTrips(false);
    };
  }, []);

  /* ---------- opening a case study ---------- */
  const open = useCallback(
    async (from: Square, to: Square | null) => {
      const p = bySquare.get(from);
      // first click wins, in every mode (reduced motion has no busy flip to wait for)
      if (!p || !p.open || busy || performance.now() - openedAt.current < 1500) return;
      openedAt.current = performance.now();
      const href = `/work/${p.slug}`;
      // Back (or Forward), or a header link, before the game's push: the visitor has
      // left; never push the game over their choice. Undo the move and the flip instead.
      const stop = new AbortController();
      const onLeave = () => stop.abort();
      window.addEventListener("popstate", onLeave);
      window.addEventListener(NAV_EVENT, onLeave);
      const done = () => {
        window.removeEventListener("popstate", onLeave);
        window.removeEventListener(NAV_EVENT, onLeave);
      };
      stop.signal.addEventListener("abort", () => {
        done();
        forgetOpened();
        openedAt.current = 0;
        frame.current?.querySelectorAll<HTMLElement>(".cboard__piece").forEach((el) => {
          el.getAnimations().forEach((a) => a.cancel());
          el.style.transform = "";
        });
        setSelected(null);
        setBusy(false);
      });
      const work = document.getElementById("work");
      // §8.5 step 2: the camera centres the board (300ms) if it is still travelling
      // to or from the table (the board is only flat and facing us while held)
      const l = lenisRef.current;
      if (mode === "camera" && work && l) {
        const top = work.getBoundingClientRect().top + window.scrollY;
        const y = Math.min(Math.max(window.scrollY, top), top + work.offsetHeight - window.innerHeight);
        if (Math.abs(y - window.scrollY) > 2) {
          setBusy(true);
          // (a wheel can replace this glide, which then never completes)
          await glideEnd(
            (end) =>
              l.scrollTo(y, {
                duration: 0.3,
                easing: (t: number) => 1 - Math.pow(1 - t, 3),
                onComplete: end,
              }),
            500,
            stop.signal,
          );
          if (stop.signal.aborted) return;
          // the camera's scrub trails the scroll a little: let it land
          await new Promise((r) => window.setTimeout(r, 220));
          if (stop.signal.aborted) return;
        }
      }
      markOpened(p.slug);
      saveReturn({
        square: from,
        offset: work ? window.scrollY - (work.getBoundingClientRect().top + window.scrollY) : 0,
        size: layoutKey(),
        entry: entryKey(),
      });
      if (mode === "reduced") {
        done();
        router.push(href);
        return;
      }
      setBusy(true);
      setHover(null);
      router.prefetch(href);
      const target = to ?? pickTarget(p.moves);
      const pieceEl = cells.current.get(from)?.querySelector<HTMLElement>(".cboard__piece");
      if (target && pieceEl) {
        const a = toCoord(from);
        const b = toCoord(target);
        const size = (cells.current.get(from)?.getBoundingClientRect().width ?? 0) || 1;
        const dx = (b.file - a.file) * size;
        const dy = (a.rank - b.rank) * size;
        const end = `translate(${dx}px, ${dy}px)`;
        await pieceEl
          .animate(
            [
              { transform: "translate(0, 0)" },
              { transform: `translate(${dx / 2}px, ${dy / 2 - 12}px)`, offset: 0.5 },
              { transform: end },
            ],
            { duration: 450, easing: SETTLE, fill: "forwards" },
          )
          .finished.catch(() => {});
        if (stop.signal.aborted) return;
        // keep it there for the clone on the veil (the animation is not cloned)
        pieceEl.style.transform = end;
      }
      setSelected(null);
      const go = () => {
        done();
        router.push(href);
      };
      if (frame.current) await flipOut(frame.current, p, go, stop.signal);
      else go();
      if (!stop.signal.aborted) setBusy(false);
    },
    [bySquare, busy, mode, router],
  );

  /* ---------- input ---------- */
  const choose = useCallback(
    (sq: Square, how: "mouse" | "touch" | "key") => {
      const p = bySquare.get(sq);
      if (p) {
        setCursor(sq);
        if (!p.open) {
          setSelected(sq);
          setSay(`${p.label}.`);
          return;
        }
        if (how === "mouse" || selected === sq) {
          void open(sq, null);
          return;
        }
        setSelected(sq);
        router.prefetch(`/work/${p.slug}`);
        setSay(`${p.label}. Press Enter again to open it, or Escape to cancel.`);
        return;
      }
      if (active && targets.has(sq)) {
        void open(active, sq);
        return;
      }
      setSelected(null);
      setSay("");
    },
    [active, bySquare, open, router, selected, targets],
  );

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (busy) return;
    // the keyboard takes over from a resting mouse: its hover no longer decides what is shown
    if (hover) setHover(null);
    if (GRID_KEYS.has(e.key)) {
      e.preventDefault();
      wantFocus.current = true;
      setCursor((c) => stepSquare(c, e.key as GridKey, e.ctrlKey || e.metaKey));
      return;
    }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      choose(cursor, "key");
      return;
    }
    if (e.key === "Escape" && (selected || hover)) {
      e.preventDefault();
      e.stopPropagation();
      setSelected(null);
      setHover(null);
      setSay("Selection cleared.");
    }
  };

  const touchFirst = !canHover;
  const sel = selected ? bySquare.get(selected) : undefined;

  return (
    <div className="cboard" data-busy={busy || undefined} ref={root}>
      <p id="cboard-help" className="sr-only">
        Each project is a piece on the board. Arrow keys move between squares. Enter on a project selects it;
        Enter again opens its case study. Escape clears.
      </p>
      <div className="cboard__frame" ref={frame}>
        <BoardFrameArt />
        <div
          ref={grid}
          role="grid"
          aria-label="Project board"
          aria-describedby="cboard-help"
          className="cboard__grid"
          onKeyDown={onKeyDown}
          onPointerDown={(e) => {
            pointer.current = e.pointerType;
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse") setHover(null);
          }}
        >
          {RANKS_DOWN.map((r) => (
            <div role="row" key={r} className="cboard__row">
              {FILES.map((f) => {
                const sq = `${f}${r}` as Square;
                const p = bySquare.get(sq);
                const isTarget = targets.has(sq);
                // a plain position (row 1 = top), so arrow-key users know where they are
                const where = `row ${9 - Number(r)}, column ${FILES.indexOf(f) + 1}`;
                const label = p
                  ? p.label
                  : isTarget && activePiece
                    ? `Empty, ${where}. Press Enter to open ${activePiece.title}.`
                    : `Empty, ${where}`;
                return (
                  <div
                    key={sq}
                    ref={(el) => {
                      if (el) cells.current.set(sq, el);
                      else cells.current.delete(sq);
                    }}
                    role="gridcell"
                    tabIndex={sq === cursor ? 0 : -1}
                    aria-label={label}
                    aria-selected={p ? selected === sq : undefined}
                    aria-disabled={p && !p.open ? true : undefined}
                    className={`cboard__sq is-${squareColour(sq)}${p ? " has-piece" : ""}${
                      active === sq ? " is-active" : ""
                    }${p && !p.open ? " is-soon" : ""}${isTarget ? " is-target" : ""}`}
                    onFocus={() => {
                      setCursor(sq);
                      warm(sq);
                    }}
                    onPointerEnter={(e) => {
                      warm(sq);
                      if (e.pointerType === "mouse" && p && !busy) setHover(sq);
                    }}
                    onClick={() => {
                      if (busy) return;
                      choose(sq, pointer.current === "mouse" ? "mouse" : "touch");
                    }}
                  >
                    {isTarget && active && (
                      <span
                        key={`${active}-${sq}`}
                        className="cboard__dot"
                        aria-hidden="true"
                        style={{ "--ring": ring(active, sq) } as CSSProperties}
                      />
                    )}
                    {p && (
                      <span className={`cboard__piece is-${p.type}`} aria-hidden="true">
                        <PieceIcon type={p.type} variant="board" size="100%" />
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        {/* coordinates (§5.8): an overlay, outside the cells, so each cell's name is only its label */}
        <div className="cboard__coords" aria-hidden="true">
          {RANKS_DOWN.map((r, i) => (
            <span
              key={r}
              className={`cboard__coord cboard__coord--rank is-${squareColour(`a${r}` as Square)}`}
              style={{ gridColumn: 1, gridRow: i + 1 }}
            >
              {r}
            </span>
          ))}
          {FILES.map((f, i) => (
            <span
              key={f}
              className={`cboard__coord cboard__coord--file is-${squareColour(`${f}1`)}`}
              style={{ gridColumn: i + 1, gridRow: 8 }}
            >
              {f}
            </span>
          ))}
        </div>
      </div>
      {/* The label (§5.8) sits under the board, never over it, so it cannot hide a move
          dot. Touch / keyboard selection turns it into the explicit way in. Space is
          reserved: no layout shift. */}
      <div className="cboard__below">
        {sel?.open && !hover ? (
          <button
            type="button"
            className="pill pill--amber cboard__open"
            onClick={() => void open(sel.square, null)}
          >
            <span className="cboard__tag-text">
              <span className="cboard__tag-name">
                <span className="sr-only">Open case study: </span>
                {sel.title}
              </span>
              <span className="cboard__tag-role" aria-hidden="true">
                {sel.role} · open case study
              </span>
            </span>
            <ArrowRight aria-hidden="true" className="nudge size-5" strokeWidth={2.25} />
          </button>
        ) : activePiece ? (
          <span className="cboard__tag" aria-hidden="true">
            <span className="cboard__tag-name">{activePiece.title}</span>
            <span className="cboard__tag-role">{activePiece.open ? activePiece.role : "Coming soon"}</span>
          </span>
        ) : (
          <p className="cboard__hint">
            {touchFirst
              ? "Tap a piece to see its project."
              : "Hover a piece to see its project. Click to open it."}
          </p>
        )}
      </div>
      <p className="sr-only" aria-live="polite" data-board-live>
        {say}
      </p>
    </div>
  );
}
