import { LEVELS, LEVEL_WORDS, type Level } from "@/lib/content/schemas";

const STEPS = LEVELS.filter((l) => l !== "Native");

/**
 * §5.7 level bar: six squares A1→C2; Native fills all six. Drawn as one masked
 * element (decorative); the text badge carries the meaning.
 */
export function LevelBar({ level }: { level: Level }) {
  const filled = level === "Native" ? STEPS.length : STEPS.indexOf(level) + 1;
  return (
    <span className="inline-flex items-center gap-3">
      <span className="level-bar" style={{ "--filled": filled } as React.CSSProperties} aria-hidden="true" />
      <span className="level-badge">
        {level === "Native" ? "N" : level}
        <span className="sr-only">, {LEVEL_WORDS[level]}</span>
      </span>
    </span>
  );
}
