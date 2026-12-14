import { LEVELS, LEVEL_WORDS, type Level } from "@/lib/content/schemas";

const STEPS = LEVELS.filter((l) => l !== "Native");

/**
 * §5.7 level bar: six squares A1→C2; Native fills all six. Drawn as one masked
 * element (decorative); the text badge carries the meaning. `badge={false}` draws
 * the bar alone, for /quick, where the level is written out in plain words.
 */
export function LevelBar({ level, badge = true }: { level: Level; badge?: boolean }) {
  const filled = level === "Native" ? STEPS.length : STEPS.indexOf(level) + 1;
  const bar = (
    <span className="level-bar" style={{ "--filled": filled } as React.CSSProperties} aria-hidden="true" />
  );
  if (!badge) return bar;
  return (
    <span className="inline-flex items-center gap-3">
      {bar}
      <span className="level-badge">
        {level === "Native" ? "N" : level}
        <span className="sr-only">, {LEVEL_WORDS[level]}</span>
      </span>
    </span>
  );
}
