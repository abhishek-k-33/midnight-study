"use client";

import { useLayoutEffect, useRef } from "react";
import { HashLink } from "@/components/chrome/HashLink";
import { FileText, Menu } from "@/components/icons";
import { HOME_NAV } from "./nav";

/**
 * The menu under 1024px: a native popover, so it opens, closes on Escape or a tap
 * outside, and gives focus back without our code (and without JavaScript). The only
 * script closes it when a section is picked, or when the page is hidden (Activity
 * keeps it mounted).
 */
export function HomeMenu({ resumeUrl }: { resumeUrl: string | null }) {
  const menu = useRef<HTMLDivElement>(null);
  const close = () => {
    if (menu.current?.matches(":popover-open")) menu.current.hidePopover();
  };
  useLayoutEffect(() => {
    const el = menu.current;
    return () => {
      if (el?.isConnected && el.matches(":popover-open")) el.hidePopover();
    };
  }, []);

  return (
    <>
      <button type="button" className="glass__chip home-menu-btn" popoverTarget="q-menu" aria-label="Menu">
        <Menu aria-hidden="true" className="size-5" />
        <span className="home-menu-btn__word">Menu</span>
      </button>
      <div ref={menu} id="q-menu" popover="auto" className="home-menu">
        <nav aria-label="Sections (menu)">
          <ul className="home-menu__list">
            {HOME_NAV.map((n) => (
              <li key={n.id}>
                <HashLink target={n.id} className="home-menu__link" before={close}>
                  {n.label}
                </HashLink>
              </li>
            ))}
            {resumeUrl && (
              <li>
                <a href={resumeUrl} className="home-menu__link home-menu__link--resume">
                  <FileText aria-hidden="true" className="size-5" />
                  Résumé (PDF)
                </a>
              </li>
            )}
          </ul>
        </nav>
      </div>
    </>
  );
}
