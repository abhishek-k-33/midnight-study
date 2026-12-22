import type { Metadata } from "next";
import Link from "next/link";
import { BoardDiagram } from "@/components/chess/BoardDiagram";
import { ArrowLeft } from "@/components/icons";
import { Board } from "@/lib/chess";

export const metadata: Metadata = { title: "Page not found" };

const EMPTY = Board.from([]);

/**
 * 404 · "Page not found": the text on the page grid, and beside it a small book
 * picture of an empty board with one square ringed (decoration; plain words only).
 */
export default function NotFound() {
  return (
    <main
      id="not-found"
      className="frame grid min-h-svh content-center items-center gap-x-16 gap-y-12 py-24 md:grid-cols-[minmax(0,38rem)_minmax(0,300px)] md:justify-start"
    >
      <div className="flex flex-col items-start gap-6">
        <p className="label text-amber-400">404 · Page not found</p>
        <h1 className="text-display-l font-display text-cream-100">Nothing here.</h1>
        <p className="max-w-[46ch] text-body text-mist-300">
          There is no page at this address. All my projects are one click away.
        </p>
        <Link href="/study#work" className="pill pill--amber">
          <ArrowLeft aria-hidden="true" className="size-5" strokeWidth={2.25} />
          Back to projects
        </Link>
      </div>
      <BoardDiagram
        board={EMPTY}
        to="e4"
        number={404}
        caption="An empty square. The projects are all back on the main page."
        className="nf__diagram w-full max-w-[300px] -rotate-1 justify-self-center md:justify-self-start"
      />
    </main>
  );
}
