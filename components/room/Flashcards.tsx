"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
} from "react";
import { entryKey, isReturnEntry } from "@/components/chess/flip";
import { PieceIcon } from "@/components/chess/PieceIcon";
import { useMotion } from "@/components/motion/MotionProvider";
import type { MotionMode } from "@/lib/motion/modes";
import {
  BOARD,
  CARD,
  cardAnchor,
  cardLabel,
  deckBox,
  FLAT,
  isShort,
  noteFoot,
  shortLayout,
  deckKey,
  levelBadge,
  levelSteps,
  slotOf,
  stripLabel,
  threadPath,
  tokenCentre,
  topsForCamera,
  visualOrder,
  type CardData,
  type CorkLayout,
  type DeckData,
  type ProofProject,
} from "@/lib/room/cork";
import { LEVEL_WORDS } from "@/lib/content/levels";

/** The flip's lift (§5.7, M5 review): rises through the turn, highest when edge-on. */
const FLIP_EASE = "cubic-bezier(0.45, 0.05, 0.25, 1)";
/** A card coming to the top of its deck: drawn up out of the file, then set down in front. */
const DRAW_EASE = "cubic-bezier(0.33, 0, 0.2, 1)";
const noop = () => () => {};

/** Description shared by every card whose level is still a suggestion. */
/** Milliseconds since `t` (a performance.now() time); for event handlers. */
const heldSince = (t: number) => performance.now() - t;

export const UNSURE_ID = "skills-unsure";

/** Back from a case study (Q4): the proof link that was followed, read once on return. */
const RETURN_KEY = "skills-return";

/**
 * The Skills flashcards (DESIGN.md §5.7) on the cork board.
 *
 *  camera   one shingled deck per group, seated on the drawn cork (RoomMotion),
 *           like an index-card file: the top card whole at the front, every
 *           other card a strip (name + badge) above it, so all the names show.
 *           A strip is a button that brings its card to the top. Each deck is
 *           a toolbar: one tab stop, arrows / Home / End move along it, Enter
 *           or Space presses (a strip: to the top; the top card: turn over).
 *           Project tokens are pinned in the middle; hovering, focusing or
 *           turning over a top card draws threads to its projects' tokens.
 *  stack    every card in a grid per group, flipping in place (no threads:
 *           the back of the card is the list of projects).
 *  reduced  the stack grid; the flip is a 150ms crossfade (CSS).
 *  no JS    front and back both shown (SkillsScene's noscript style).
 *
 * A card is a toggle button (aria-pressed, "React, Fluent C1. Show projects")
 * lying under its two faces; the faces take no clicks except the links on the
 * back, so a click anywhere else on the card turns it. The face not shown is
 * inert. A strip's button only covers the strip.
 *
 * State survives mode switches: which cards are turned over, and each deck's
 * top card. Entering camera mode, a deck shows the card last turned over (or
 * the one with keyboard focus), so what was in use stays in view.
 */
export function Flashcards({ decks, tokens }: { decks: DeckData[]; tokens: ProofProject[] }) {
  const { mode } = useMotion();
  const camera = mode === "camera";
  // false on the server and during hydration: no inert, no roving tab stops,
  // nothing hidden from assistive tech until the cards can actually turn
  const ready = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const decksOn = ready && camera;

  /** turned-over cards, most recent last */
  const [flipped, setFlipped] = useState<string[]>([]);
  /** each deck's top card (camera) */
  const [tops, setTops] = useState<Record<string, number>>({});
  /** card under the mouse / holding keyboard focus (threads, the deck's tab stop) */
  const [hover, setHover] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const root = useRef<HTMLDivElement>(null);
  /** camera, short windows: the vertical unit (px), the layout, the board's height in those units */
  const [fit, setFit] = useState<{ k: number; L: CorkLayout; units: number } | null>(null);
  const cards = useRef(new Map<string, HTMLLIElement>());
  // when keyboard focus last arrived on the board (Q1, camera)
  const focusedAt = useRef(-Infinity);

  // Entering camera mode: each deck shows its card in use (adjusting state
  // while rendering, React's pattern for "state from a changed input").
  const [seenMode, setSeenMode] = useState<MotionMode>(mode);
  if (seenMode !== mode) {
    setSeenMode(mode);
    if (mode === "camera") setTops(topsForCamera(decks, tops, flipped, focus));
  }

  const topOf = (d: DeckData) => Math.min(tops[d.id] ?? 0, d.cards.length - 1);
  const button = (id: string) => cards.current.get(id)?.querySelector<HTMLButtonElement>(".fcard__flip");

  // Q1: when keyboard focus arrived on the board (camera). A board the camera
  // has moved away from ignores Enter / Space on its cards (press, below) once
  // focus has been there 1.5s; focus itself stays where it is (it is never
  // dropped to <body>: that loses the visitor's place, WCAG 2.4.3). A card
  // focused from elsewhere glides the camera here (about a second), and the
  // board is faded until it lands: that press still counts.
  useEffect(() => {
    const board = root.current;
    if (!camera || !board) return;
    // focus already on the board (e.g. a mode switch) counts from now
    focusedAt.current = board.contains(document.activeElement) ? performance.now() : -Infinity;
    const onFocusIn = () => {
      focusedAt.current = performance.now();
    };
    board.addEventListener("focusin", onFocusIn);
    return () => board.removeEventListener("focusin", onFocusIn);
  }, [camera]);

  // Camera, short windows (the plain board would be under 660px tall): strips
  // of at least 24px (WCAG 2.5.8). The board then gets more of the window's
  // height (data-short, skills.css) and its content a vertical unit of its own
  // (shortLayout): cards keep their width (names as before), the strips are
  // spread to 24px, pads and the row gap are tighter. Tall windows, stack,
  // reduced motion and no JS keep the plain board (nothing set here).
  useEffect(() => {
    const board = root.current?.querySelector<HTMLElement>(".cork__board");
    if (!camera || !board) return;
    const measure = () => {
      const h = board.offsetHeight;
      const w = board.offsetWidth;
      if (!h || !w) return;
      if (!isShort(h, window.innerHeight)) return setFit(null);
      const { k, L } = shortLayout(h, w / BOARD.w);
      const units = h / k;
      setFit((f) =>
        f && Math.abs(f.k - k) < 1e-4 && Math.abs(f.units - units) < 0.01 ? f : { k, L, units },
      );
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(board);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
      setFit(null);
    };
  }, [camera]);
  const short = camera ? fit : null;
  const L = short ? short.L : FLAT;

  // Q4: back from a case study, focus returns to the proof link that was followed.
  useEffect(() => {
    // Only when the room is shown again on the very history entry the link was
    // followed from (Navigation API key; elsewhere, a traversal just now), never
    // after a fresh link home. This effect can run before popstate fires (the
    // page is re-shown first), so popstate cannot tell.
    let saved: { card: string; href: string; entry: string } | null = null;
    try {
      saved = JSON.parse(sessionStorage.getItem(RETURN_KEY) ?? "null");
    } catch {
      return;
    }
    if (!saved || typeof saved.card !== "string" || !isReturnEntry({ entry: saved.entry ?? "" })) return;
    const { card, href } = saved;
    const t = window.setTimeout(() => {
      // used once; removed here, not above, so a Strict Mode re-run still finds it
      try {
        sessionStorage.removeItem(RETURN_KEY);
      } catch {
        /* storage off */
      }
      const li = cards.current.get(card);
      const link = li?.querySelector<HTMLAnchorElement>(`.fcard__back a[href="${CSS.escape(href)}"]`);
      const target =
        link && !link.closest("[inert]") ? link : li?.querySelector<HTMLButtonElement>(".fcard__flip");
      target?.focus({ preventScroll: true });
    }, 60);
    return () => window.clearTimeout(t);
  }, []);

  const toggle = (id: string) => {
    setFlipped((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));
    // the card lifts as it turns, highest when edge-on (§5.7); CSS turns it
    const lift = cards.current.get(id)?.querySelector<HTMLElement>(".fcard__lift");
    if (lift && mode !== "reduced") {
      lift.getAnimations().forEach((a) => a.cancel());
      lift.animate(
        [{ transform: "none" }, { transform: "translateY(-8px)", offset: 0.5 }, { transform: "none" }],
        { duration: 520, easing: FLIP_EASE },
      );
    }
  };

  /** Camera: bring card `i` of deck `d` to the top (from its strip). */
  const toTop = (d: DeckData, i: number) => {
    const from = topOf(d);
    if (i === from) return;
    setTops((t) => ({ ...t, [d.id]: i }));
    // the card put back in the file is turned face up again, like a real deck,
    // and the one drawn out arrives front up
    const leaving = d.cards[from].id;
    const coming = d.cards[i].id;
    setFlipped((f) => f.filter((x) => x !== leaving && x !== coming));
    setSaid(`${d.cards[i].name} is on top of ${d.group}`);
    // CSS slides every card to its new slot; the chosen one is drawn up out of
    // the file first, then set down in front (one size read per press)
    const el = cards.current.get(d.cards[i].id);
    if (!el) return;
    const cu = el.offsetWidth / CARD.w || 1;
    const tilt = (decks.indexOf(d) % 2 === 0 ? -1 : 1) * 2;
    el.getAnimations().forEach((a) => a.finish());
    el.animate(
      [
        { transform: "none" },
        { transform: `translateY(${(-30 * cu).toFixed(1)}px) rotate(${tilt}deg)`, offset: 0.4 },
        { transform: "none" },
      ],
      { duration: 480, easing: DRAW_EASE },
    );
  };

  const press = (d: DeckData, i: number) => {
    // Q1: a board the camera has moved away from ignores Enter / Space (focus
    // can still be on a card until the blur above; clicks never reach it, a
    // faded scene takes no pointer events). Focus that has just arrived is the
    // camera gliding here: that press counts (same 1.5s as the blur).
    if (
      camera &&
      root.current?.closest("[data-scene]")?.hasAttribute("data-faded") &&
      heldSince(focusedAt.current) >= 1500
    )
      return;
    if (decksOn && i !== topOf(d)) toTop(d, i);
    else toggle(d.cards[i].id);
  };

  /** The deck's toolbar keys (camera): move focus along the deck as it shows. */
  const onDeckKey = (e: KeyboardEvent<HTMLDivElement>, d: DeckData) => {
    // Alt+Arrow (history), Ctrl+Home/End (page) and the like are not ours
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const t = e.target as Element;
    if (!t.classList.contains("fcard__flip")) return; // a proof link keeps its keys
    const order = visualOrder(topOf(d), d.cards.length);
    const at = order.findIndex((i) => button(d.cards[i].id) === t);
    const k = deckKey(e.key, at, order.length);
    if (at < 0 || k === null) return;
    e.preventDefault();
    button(d.cards[order[k]].id)?.focus();
  };

  // threads (camera): the card being pointed at, else the focused one, else
  // the card last turned over that is still on top of its deck
  const onTop = (id: string) => decks.some((d) => d.cards[topOf(d)]?.id === id);
  const active =
    (hover && onTop(hover) ? hover : null) ??
    (focus && onTop(focus) ? focus : null) ??
    [...flipped].reverse().find(onTop) ??
    null;
  const activeDeck = active ? decks.findIndex((d) => d.cards.some((c) => c.id === active)) : -1;
  const activeCard = activeDeck >= 0 ? decks[activeDeck].cards.find((c) => c.id === active) : undefined;
  const linked = new Set(activeCard?.proof.map((p) => p.slug));

  const onBlur = (e: FocusEvent<HTMLElement>, id: string) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocus((f) => (f === id ? null : f));
  };
  const unsure = decks.some((d) => d.cards.some((c) => c.unsure));

  return (
    <div
      ref={root}
      className="cork"
      data-flashcards
      data-ready={ready || undefined}
      data-short={short ? "" : undefined}
      style={
        {
          "--bw": BOARD.w,
          "--bh": BOARD.h,
          ...(short && {
            "--cuy": `${short.k.toFixed(4)}px`,
            "--strip": Number(L.strip.toFixed(3)),
            "--note-y": Number(noteFoot(L).toFixed(2)),
          }),
        } as CSSProperties
      }
    >
      <div className="cork__board">
        {unsure && (
          <p className="cork__pencil">
            <span>Levels pencilled in,</span> <span>still to confirm</span>
          </p>
        )}

        {/* camera only: string from the active card to its projects' tokens */}
        <svg
          className="cork__threads"
          viewBox={`0 0 ${BOARD.w} ${short ? Number(short.units.toFixed(2)) : BOARD.h}`}
          // short board: the two axes have their own units (cu across, k down)
          preserveAspectRatio={short ? "none" : undefined}
          aria-hidden="true"
          focusable="false"
        >
          {activeCard && (
            <g key={activeCard.id}>
              {activeCard.proof.map((p, k) => {
                const i = tokens.findIndex((t) => t.slug === p.slug);
                if (i < 0) return null;
                const n = decks[activeDeck].cards.length;
                const from = cardAnchor(activeDeck, n, L);
                const d = threadPath(activeDeck, from, tokenCentre(i, tokens.length, L));
                return (
                  <g key={p.slug} style={{ "--k": k } as CSSProperties}>
                    <path className="cork__thread-case" d={d} pathLength={1} />
                    <path className="cork__thread" d={d} pathLength={1} />
                    <circle className="cork__thread-pin" cx={from.x} cy={from.y} r={4} />
                  </g>
                );
              })}
            </g>
          )}
        </svg>

        <ul className="cork__tokens" aria-hidden="true">
          {tokens.map((t, i) => {
            const c = tokenCentre(i, tokens.length, L);
            return (
              <li
                key={t.slug}
                className="ctoken"
                data-on={linked.has(t.slug) || undefined}
                data-dim={(activeCard && !linked.has(t.slug)) || undefined}
                style={{ "--x": c.x, "--y": c.y } as CSSProperties}
              >
                <span className="ctoken__disc">
                  <PieceIcon type={t.piece} variant="board" size="100%" />
                </span>
                <span className="ctoken__label">{t.title}</span>
              </li>
            );
          })}
        </ul>

        {decks.map((d, g) => {
          const n = d.cards.length;
          const top = topOf(d);
          const box = deckBox(g, n, L);
          const headId = `deck-${d.id}`;
          // the deck's one tab stop: the card with focus, else the top card
          const fi = focus ? d.cards.findIndex((c) => c.id === focus) : -1;
          const rove = fi >= 0 ? fi : top;
          return (
            <div
              key={d.id}
              className="deck"
              role={decksOn ? "toolbar" : "group"}
              aria-orientation={decksOn ? "vertical" : undefined}
              aria-labelledby={headId}
              onKeyDown={decksOn ? (e) => onDeckKey(e, d) : undefined}
              style={{ "--x": box.x, "--y": box.y, "--h": box.h, "--n": n } as CSSProperties}
            >
              <h3 id={headId} className="deck__label">
                {d.group}
              </h3>
              <ul className="deck__cards">
                {d.cards.map((c, i) => {
                  const buried = decksOn && i !== top;
                  return (
                    <Card
                      key={c.id}
                      card={c}
                      flipped={flipped.includes(c.id)}
                      slot={slotOf(i, top, n)}
                      ready={ready}
                      buried={buried}
                      tabIndex={decksOn && i !== rove ? -1 : undefined}
                      register={(el) => {
                        if (el) cards.current.set(c.id, el);
                        else cards.current.delete(c.id);
                      }}
                      onPress={() => press(d, i)}
                      onFollow={(href) => {
                        try {
                          sessionStorage.setItem(
                            RETURN_KEY,
                            JSON.stringify({ card: c.id, href, entry: entryKey() }),
                          );
                        } catch {
                          /* storage off: no focus return */
                        }
                      }}
                      onPointerEnter={(e) => e.pointerType === "mouse" && setHover(c.id)}
                      onPointerLeave={() => setHover((h) => (h === c.id ? null : h))}
                      onFocus={() => setFocus(c.id)}
                      onBlur={(e) => onBlur(e, c.id)}
                    />
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
      <p className="sr-only" aria-live="polite">
        {said}
      </p>
      <p id={UNSURE_ID} hidden>
        Level still to confirm.
      </p>
    </div>
  );
}

function Card({
  card,
  flipped,
  slot,
  ready,
  buried,
  tabIndex,
  register,
  onPress,
  onFollow,
  onPointerEnter,
  onPointerLeave,
  onFocus,
  onBlur,
}: {
  card: CardData;
  flipped: boolean;
  slot: number;
  ready: boolean;
  buried: boolean;
  tabIndex: number | undefined;
  register: (el: HTMLLIElement | null) => void;
  onPress: () => void;
  onFollow: (href: string) => void;
  onPointerEnter: (e: React.PointerEvent) => void;
  onPointerLeave: () => void;
  onFocus: () => void;
  onBlur: (e: FocusEvent<HTMLElement>) => void;
}) {
  const filled = levelSteps(card.level);
  // a strip shows the front; its back stays shut (state is kept for the grid)
  const showBack = flipped && !buried;
  return (
    <li
      ref={register}
      className="fcard"
      data-flipped={showBack || undefined}
      data-buried={buried || undefined}
      style={
        {
          "--slot": slot,
          "--rows": Math.max(1, card.proof.length),
          "--len": Math.max(8, card.name.length),
        } as CSSProperties
      }
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      onFocus={onFocus}
      onBlur={onBlur}
    >
      <button
        type="button"
        className="fcard__flip"
        tabIndex={tabIndex}
        aria-pressed={buried ? undefined : showBack}
        aria-label={buried ? stripLabel(card.name, card.level) : cardLabel(card.name, card.level)}
        aria-describedby={card.unsure ? UNSURE_ID : undefined}
        onClick={onPress}
      />
      <div className="fcard__lift">
        <div className="fcard__inner">
          <div
            className="fcard__face fcard__front"
            aria-hidden={ready || undefined}
            inert={ready && showBack}
          >
            {/* the strip (camera, under the top card): name + badge, small */}
            <p className="fcard__tab">
              <span className="fcard__tab-name">{card.name}</span>
              <span className="fcard__tab-badge">{levelBadge(card.level)}</span>
            </p>
            <div className="fcard__body">
              <p className="fcard__top">
                <span className="fcard__name">{card.name}</span>
                <span className="fcard__badge">{levelBadge(card.level)}</span>
              </p>
              <p className="fcard__word" data-unsure={card.unsure || undefined}>
                {LEVEL_WORDS[card.level]}
              </p>
              <p className="fcard__bar" data-native={card.level === "Native" || undefined}>
                {[0, 1, 2, 3, 4, 5].map((k) => (
                  <span key={k} data-on={k < filled || undefined} />
                ))}
              </p>
              <p className="fcard__foot">
                {card.proof.map((p) => (
                  <PieceIcon key={p.slug} type={p.piece} className="fcard__fig" size={18} />
                ))}
                <span className="fcard__count">{proofCount(card.proof.length)}</span>
              </p>
            </div>
          </div>
          <div className="fcard__face fcard__back" inert={ready && !showBack}>
            <p className="fcard__proof-label">
              Proof<span className="fcard__proof-of"> · {card.name}</span>
            </p>
            {card.proof.length === 0 ? (
              <p className="fcard__none">No project on the board uses it yet.</p>
            ) : (
              <ul className="fcard__proof">
                {card.proof.map((p) => (
                  <li key={p.slug}>
                    <PieceIcon type={p.piece} className="fcard__piece" size={18} />
                    <span className="fcard__proj">
                      {p.caseStudy ? (
                        <Link
                          href={`/work/${p.slug}`}
                          className="link-paper fcard__link"
                          onClick={(e) => {
                            // a new tab / window (or a prevented click) leaves this page
                            // where it is: nothing to come back to
                            if (
                              e.defaultPrevented ||
                              e.button !== 0 ||
                              e.metaKey ||
                              e.ctrlKey ||
                              e.shiftKey ||
                              e.altKey
                            )
                              return;
                            onFollow(`/work/${p.slug}`);
                          }}
                        >
                          {p.title}
                          <span className="sr-only">, case study</span>
                        </Link>
                      ) : (
                        <span className="fcard__soon">{p.title}</span>
                      )}
                      <span className="fcard__meta">{p.meta}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <span className="fcard__again" aria-hidden="true">
              <TurnBack /> turn back
            </span>
          </div>
        </div>
      </div>
    </li>
  );
}

/** The foot of a card's front, beside its projects' pieces: how many there are. */
const proofCount = (n: number) => (n === 0 ? "no project yet" : n === 1 ? "1 project" : `${n} projects`);

/** A small hand-drawn "turn back" arrow (decorative). */
function TurnBack() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M3.5 6.5a5 5 0 1 1 .8 5.2" />
      <path d="M3 3v3.6h3.6" />
    </svg>
  );
}
