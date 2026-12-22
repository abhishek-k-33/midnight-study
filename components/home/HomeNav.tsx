"use client";

import { useEffect, useState } from "react";
import { HashLink } from "@/components/chrome/HashLink";
import { HOME_NAV } from "./nav";

/** Desktop section links. The one in the middle of the screen is marked (`aria-current`). */
export function HomeNav() {
  const [current, setCurrent] = useState<string | null>(null);
  useEffect(() => {
    const inView = new Set<string>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) inView.add(e.target.id);
          else inView.delete(e.target.id);
        }
        setCurrent(HOME_NAV.find((n) => inView.has(n.id))?.id ?? null);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    for (const n of HOME_NAV) {
      const el = document.getElementById(n.id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, []);

  return (
    <nav aria-label="Sections" className="glass__chip home-nav">
      {HOME_NAV.map((n) => (
        <HashLink
          key={n.id}
          target={n.id}
          className="home-nav__link"
          aria-current={current === n.id ? "true" : undefined}
        >
          {n.label}
        </HashLink>
      ))}
    </nav>
  );
}
