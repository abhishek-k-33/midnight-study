import type { Metadata } from "next";
import Link from "next/link";
import { BoardDiagram } from "@/components/chess/BoardDiagram";
import { ArrowLeft } from "@/components/icons";
import { Board } from "@/lib/chess";

export const metadata: Metadata = { title: "Page not found" };

const EMPTY = Board.from([]);

/**
 * 404 · "Illegal move": the text on the page grid, and beside it a small book
 * diagram of an empty board with the missing square ringed (the full Mero
 * version arrives in milestone 9).
 */
export default function NotFound() {
  return (
    <main
      id="not-found"
      className="frame grid min-h-svh content-center items-center gap-x-16 gap-y-12 py-24 md:grid-cols-[minmax(0,38rem)_minmax(0,300px)] md:justify-start"
    >
      <div className="flex flex-col items-start gap-6">
        <p className="label text-amber-400">404 · Illegal move</p>
        <h1 className="text-display-l font-display text-cream-100">That square is empty.</h1>
        <p className="max-w-[46ch] text-body text-mist-300">
          There is no page here. The games are all on the board in the room.
        </p>
        <Link href="/study#work" className="pill pill--amber">
          <ArrowLeft aria-hidden="true" className="size-5" strokeWidth={2.25} />
          Back to the board
        </Link>
      </div>
      <BoardDiagram
        board={EMPTY}
        to="e4"
        number={404}
        caption="Nothing stands on e4. Every piece is on the board in the room."
        className="nf__diagram w-full max-w-[300px] -rotate-1 justify-self-center md:justify-self-start"
      />
    </main>
  );
}
