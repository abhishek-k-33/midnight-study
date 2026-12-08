import { RESULT_WORDS, formatResult, type Result } from "@/lib/content/schemas";

const STYLES: Record<Result, string> = {
  "1-0": "bg-mark-good text-cream-100 border-mark-good",
  "½-½": "bg-cream-200 text-ink-900 border-ink-900",
  "0-1": "bg-mark-bad text-cream-100 border-mark-bad",
};

/** §5.9.3: score + word, so colour never carries the meaning alone. */
export function ResultChip({ result }: { result: Result }) {
  return (
    <span
      className={`inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-pill border-2 px-3 font-display text-[16px] leading-none ${STYLES[result]}`}
    >
      <span className="font-bold tabular-nums">{formatResult(result)}</span>
      <span className="font-sans text-[14px] font-semibold">{RESULT_WORDS[result]}</span>
    </span>
  );
}
