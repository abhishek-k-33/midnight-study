"use client";

import Link from "next/link";
import type { MouseEvent, ReactNode } from "react";
import { ArrowLeft } from "@/components/icons";
import { useMotion } from "@/components/motion/MotionProvider";
import { backTarget, coverForBack, rearmReturn, type BookHead } from "@/components/chess/flip";

/**
 * "← Back to the board" (DESIGN.md §5.9.13, §8.5). When the previous history entry
 * is the room entry this game was opened from (flip.ts backTarget): go back, so
 * the room's entry is reused and the board is restored, with the cream page laid
 * over the book to flip back into the board. Any other way here (a shared link,
 * the skip link, another page in between): a plain link to the projects on "/".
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
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const ret = backTarget(slug);
    if (!ret) return;
    e.preventDefault();
    rearmReturn(ret);
    // this page's book: another game may stay mounted, hidden, beside it (Activity)
    const book = e.currentTarget.closest(".book-page")?.querySelector<HTMLElement>(".book");
    if (book && mode !== "reduced") coverForBack(book, head);
    window.history.back();
  };
  return (
    <Link href="/#q-work" className={className} onClick={onClick}>
      <ArrowLeft aria-hidden="true" className="size-5" strokeWidth={2.25} />
      {children ?? "Back to the board"}
    </Link>
  );
}
