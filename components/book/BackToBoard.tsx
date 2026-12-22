"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore, type MouseEvent, type ReactNode } from "react";
import { ArrowLeft } from "@/components/icons";
import { useMotion } from "@/components/motion/MotionProvider";
import { coverForBack, planBack, rearmReturn, resetLeaving, type BookHead } from "@/components/chess/flip";
import { prefersStudy, projectsHref, subscribeView } from "@/lib/view-choice";

/**
 * "← Back to projects" (DESIGN.md §5.9.13, §8.5). When the previous history entry
 * is the room entry this game was opened from (flip.ts backTarget): go back, so
 * the room's entry is reused and the board is restored, with the cream page laid
 * over the book to flip back into the board. Opened from "/" or elsewhere in the
 * room: plain history back. Any other way here (a shared link, the skip link,
 * another page in between): a link to the projects of the remembered view.
 */
export function BackToBoard({
  slug,
  head,
  className = "pill",
  children,
}: {
  slug: string;
  head: BookHead;
  className?: string;
  children?: ReactNode;
}) {
  const { mode } = useMotion();
  const study = useSyncExternalStore(subscribeView, prefersStudy, () => false);
  // runs each time this page is shown, also after being kept hidden (Activity)
  useEffect(resetLeaving, []);
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const plan = planBack(slug);
    if (plan.to === "link") return;
    e.preventDefault();
    if (plan.to === "ignore") return;
    if (plan.to === "flip") {
      rearmReturn(plan.ret);
      // this page's book: another game may stay mounted, hidden, beside it (Activity)
      const book = e.currentTarget.closest(".book-page")?.querySelector<HTMLElement>(".book");
      if (book && mode !== "reduced") coverForBack(book, head);
    }
    window.history.back();
  };
  return (
    <Link href={projectsHref(study)} className={className} onClick={onClick}>
      <ArrowLeft aria-hidden="true" className="size-5" strokeWidth={2.25} />
      {children ?? "Back to projects"}
    </Link>
  );
}
