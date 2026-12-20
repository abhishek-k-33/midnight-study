import type { ReadingErrors, ReadingValues } from "./reading-form";

/** useActionState shapes for the two client forms (plain JSON). Pure. */

export type ReadingState =
  | { status: "idle"; n: number }
  | { status: "saved"; values: ReadingValues; n: number }
  | { status: "invalid"; errors: ReadingErrors; values: ReadingValues; n: number }
  | { status: "error"; values: ReadingValues; n: number };

export type ChessState =
  | { status: "idle"; n: number }
  | { status: "off"; n: number }
  | { status: "empty"; reason: string; checkedAt: string; n: number }
  | {
      status: "live" | "stale";
      rating: number;
      games: number;
      fetchedAt: string;
      checkedAt: string;
      reason?: string;
      age?: string;
      n: number;
    };

export const READING_IDLE: ReadingState = { status: "idle", n: 0 };
export const CHESS_IDLE: ChessState = { status: "idle", n: 0 };
