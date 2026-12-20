"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { refreshChessAction } from "@/lib/admin/actions";
import { CHESS_IDLE, type ChessState } from "@/lib/admin/states";
import { formatUtc } from "@/lib/admin/time";

/**
 * "Refresh Chess.com" (design/m7/ADMIN.md §8, §11): useActionState + a
 * permalink, so it also works as a plain POST without JS. The result goes in
 * a polite live region. Disabled, with the reason shown, when the service
 * key is missing (the snapshot could not be saved).
 */
export function ChessRefresh({ disabledReason }: { disabledReason: string | null }) {
  const [state, formAction] = useActionState(refreshChessAction, CHESS_IDLE, "/admin#chess");
  return (
    <form action={formAction} className="admin-chess">
      <Submit disabledReason={disabledReason} />
      {disabledReason && (
        <p id="chess-off" className="admin-note admin-note--bad">
          {disabledReason}
        </p>
      )}
      <p aria-live="polite" className="admin-chess__result">
        {resultText(state)}
      </p>
    </form>
  );
}

function Submit({ disabledReason }: { disabledReason: string | null }) {
  const { pending } = useFormStatus();
  const off = pending || disabledReason !== null;
  return (
    <button
      type="submit"
      className="pill pill--amber"
      disabled={off}
      aria-disabled={off || undefined}
      aria-describedby={disabledReason ? "chess-off" : undefined}
    >
      {pending ? "Asking Chess.com…" : "Refresh Chess.com"}
    </button>
  );
}

export function resultText(s: ChessState): string {
  switch (s.status) {
    case "idle":
      return "";
    case "off":
      return "Service key missing: nothing was fetched.";
    case "live":
      return `Live: ${s.rating} Rapid (${s.games} games), checked ${formatUtc(s.checkedAt)}.`;
    case "stale":
      return `Chess.com didn't answer (${s.reason}); kept the last good value from ${s.age ?? "earlier"}: ${s.rating} Rapid.`;
    case "empty":
      return `Chess.com didn't answer (${s.reason}). No data yet.`;
  }
}
