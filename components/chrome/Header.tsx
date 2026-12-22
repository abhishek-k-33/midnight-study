"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { MeroAvatar } from "@/components/cat/MeroAvatar";
import { FileText, List, X } from "@/components/icons";
import { restIterations } from "@/lib/motion/board";
import { CopyEmail } from "./CopyEmail";
import { HashLink } from "./HashLink";
import { NAV } from "./nav";
import { SimpleViewLink } from "./SimpleViewLink";
import { StudyLogoLink } from "./StudyLogoLink";

/**
 * Site header (DESIGN.md §5.1): one frosted cream glass pill with a running
 * chessboard in its left end; logo + nav on cream chips; email + Copy
 * and Simple view on the right. Below 1024px the nav, email and Simple
 * view move into a full-screen Menu sheet.
 */
export function Header({
  name,
  monogram,
  email,
  resumeUrl = null,
}: {
  name: string;
  monogram: string;
  email: string;
  /** the public PDF (content/site.ts): a real link in the menu; muted "coming soon" text while null */
  resumeUrl?: string | null;
}) {
  const header = useRef<HTMLElement>(null);
  const nav = useRef<HTMLElement>(null);
  const hl = useRef<HTMLSpanElement>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  const [current, setCurrent] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  /* ---------- nav highlight ---------- */
  const place = useCallback((id: string | null) => {
    const el = hl.current;
    const box = nav.current;
    if (!el || !box) return;
    const link = id ? box.querySelector<HTMLAnchorElement>(`a[data-id="${id}"]`) : null;
    if (!link) {
      el.style.opacity = "0";
      return;
    }
    el.style.opacity = "1";
    el.style.transform = `translateX(${link.offsetLeft}px)`;
    el.style.width = `${link.offsetWidth}px`;
  }, []);

  const shown = hover ?? current;
  useEffect(() => place(shown), [shown, place]);

  // Re-place after fonts swap or the chip resizes.
  useEffect(() => {
    const box = nav.current;
    if (!box) return;
    const ro = new ResizeObserver(() => place(shown));
    ro.observe(box);
    return () => ro.disconnect();
  }, [shown, place]);

  /* ---------- current section ---------- */
  useEffect(() => {
    const els = NAV.map((n) => document.getElementById(n.id)).filter((e): e is HTMLElement => !!e);
    if (els.length === 0) return;
    const visible = new Map<string, boolean>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) visible.set(e.target.id, e.isIntersecting);
        const first = NAV.find((n) => visible.get(n.id));
        setCurrent(first ? first.id : null);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);

  /* ---------- hide on scroll down, show on scroll up ---------- */
  useEffect(() => {
    let last = window.scrollY;
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const y = window.scrollY;
        // Stay visible while a keyboard user is in the header. :focus-visible, not
        // "contains focus": a mouse click on a nav link leaves focus there.
        const keyboardInside = !!header.current?.querySelector(":focus-visible");
        if (y < 80 || keyboardInside) {
          setHidden(false);
          last = y;
        } else if (y - last >= 8) {
          setHidden(true);
          last = y;
        } else if (last - y >= 8) {
          setHidden(false);
          last = y;
        }
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  /* ---------- the running board ----------
     CSS runs it 3 cycles on load, then it rests (header.css). It runs again while
     the pill is hovered or holds keyboard focus (the menu sheet does not count: it covers
     the page), and when that ends it finishes the cycle it is in (restIterations).
     Reduced motion: no animation, so nothing here does anything. Once play() has
     been called the CSS play-state no longer applies, so the hidden-tab pause is
     done here too (the data-paused attribute covers the time before that). */
  useEffect(() => {
    const head = header.current;
    const pill = head?.querySelector<HTMLElement>(".glass");
    const tile = pill?.querySelector<HTMLElement>(".glass__board i");
    if (!head || !pill || !tile) return;
    const anim = () => tile.getAnimations()[0];
    const run = () => {
      const a = anim();
      if (!a?.effect) return;
      a.effect.updateTiming({ iterations: Infinity });
      if (!document.hidden && a.playState !== "running") a.play();
    };
    const rest = () => {
      const a = anim();
      if (!a?.effect) return;
      const t = a.currentTime === null ? 0 : Number(a.currentTime);
      a.effect.updateTiming({ iterations: restIterations(t, Number(a.effect.getTiming().duration)) });
    };
    // keyboard focus, like the hide-on-scroll above: a mouse click leaves focus
    // on a nav link, which must not keep the board running after the pointer left
    const keyboardInside = () => !!pill.querySelector(":focus-visible");
    const onEnter = () => run();
    const onLeave = () => {
      if (!keyboardInside()) rest();
    };
    const onFocusIn = (e: FocusEvent) => {
      if ((e.target as Element).matches(":focus-visible")) run();
    };
    const onFocusOut = (e: FocusEvent) => {
      if (!pill.contains(e.relatedTarget as Node | null) && !pill.matches(":hover")) rest();
    };
    const onVis = () => {
      head.toggleAttribute("data-paused", document.hidden);
      const a = anim();
      if (!a) return;
      if (document.hidden) {
        if (a.playState === "running") a.pause();
      } else if (a.playState === "paused") a.play();
    };
    pill.addEventListener("pointerenter", onEnter);
    pill.addEventListener("pointerleave", onLeave);
    pill.addEventListener("focusin", onFocusIn);
    pill.addEventListener("focusout", onFocusOut);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      pill.removeEventListener("pointerenter", onEnter);
      pill.removeEventListener("pointerleave", onLeave);
      pill.removeEventListener("focusin", onFocusIn);
      pill.removeEventListener("focusout", onFocusOut);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  /* ---------- menu sheet: close it when the layout grows past the Menu button (≥ 1024) ---------- */
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 64rem)");
    const onChange = () => {
      if (mq.matches) sheet.current?.close();
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  /* ---------- menu sheet: close it when this page is hidden ----------
     cacheComponents keeps the page mounted but hidden (Activity) on navigation;
     a modal left open there would make the visible page inert. The cleanup runs on hide. */
  useLayoutEffect(() => {
    const dialog = sheet.current;
    return () => dialog?.close();
  }, []);

  const openSheet = () => {
    sheet.current?.showModal();
    setMenuOpen(true);
  };
  const closeSheet = () => sheet.current?.close();

  return (
    <header
      ref={header}
      className="site-header"
      data-hidden={hidden || undefined}
      onFocus={() => setHidden(false)}
    >
      <div className="glass">
        <div className="glass__board" aria-hidden="true">
          <i />
        </div>

        <StudyLogoLink
          className="glass__chip glass__logo"
          aria-label={`${monogram}, ${name}, Midnight Study home`}
        >
          <span className="glass__avatar">
            <MeroAvatar />
          </span>
          <span aria-hidden="true" className="glass__mono">
            {monogram}
          </span>
        </StudyLogoLink>

        <nav
          ref={nav}
          aria-label="Main"
          className="glass__chip glass__nav"
          onPointerLeave={() => setHover(null)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHover(null);
          }}
        >
          <span ref={hl} className="glass__hl" aria-hidden="true" />
          {NAV.map((n) => (
            // HashLink: router-owned #hash history entry (Back/Forward stay correct) + moves focus
            <HashLink
              key={n.id}
              target={n.id}
              data-id={n.id}
              className={shown === n.id ? "is-on" : undefined}
              aria-current={current === n.id ? "true" : undefined}
              onPointerEnter={() => setHover(n.id)}
              onFocus={() => setHover(n.id)}
            >
              {n.label}
            </HashLink>
          ))}
        </nav>

        <div className="glass__end">
          <CopyEmail email={email} className="glass__email" addressClassName="glass__addr" />
          <SimpleViewLink href="/" fade className="glass__quick">
            <List aria-hidden="true" className="size-5" />
            Simple view
          </SimpleViewLink>
          <button
            type="button"
            className="glass__chip glass__menu"
            onClick={openSheet}
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            aria-controls="menu-sheet"
          >
            Menu
          </button>
        </div>
      </div>

      {/* Mobile / tablet menu sheet (§5.1): native modal dialog = focus trap + Escape + focus return. */}
      <dialog
        ref={sheet}
        id="menu-sheet"
        className="sheet"
        aria-label="Menu"
        onClose={() => setMenuOpen(false)}
        onClick={(e) => e.target === e.currentTarget && closeSheet()}
      >
        <div className="sheet__inner">
          <div className="sheet__top">
            <p className="label text-mist-400">The Midnight Study</p>
            <button type="button" className="sheet__close" onClick={closeSheet} aria-label="Close menu">
              <X aria-hidden="true" className="size-6" />
            </button>
          </div>
          <nav aria-label="Main (menu)">
            <ul className="sheet__list">
              {NAV.map((n) => (
                <li key={n.id}>
                  {/* close first (focus returns to Menu), then focus moves on to the section */}
                  <HashLink target={n.id} className="pill sheet__pill" before={closeSheet}>
                    {n.label}
                  </HashLink>
                </li>
              ))}
            </ul>
          </nav>
          <div className="sheet__extra">
            <CopyEmail email={email} className="sheet__email" />
            <SimpleViewLink href="/" fade className="pill sheet__pill" onClick={closeSheet}>
              <List aria-hidden="true" className="size-5" />
              Simple view
            </SimpleViewLink>
            {resumeUrl ? (
              <a href={resumeUrl} className="pill sheet__pill">
                <FileText aria-hidden="true" className="size-5" />
                Résumé (PDF)
              </a>
            ) : (
              // not a control: plain muted text, not a pill that looks pressable
              <p className="inline-flex min-h-11 items-center gap-2 px-6 text-[17px] text-mist-400">
                <FileText aria-hidden="true" className="size-5" />
                Résumé · coming soon
              </p>
            )}
          </div>
        </div>
      </dialog>
    </header>
  );
}
