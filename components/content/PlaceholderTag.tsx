/** Visible marker for example content that must be replaced before launch. */
export function PlaceholderTag({
  className = "",
  tone = "night",
  children = "Placeholder",
}: {
  className?: string;
  tone?: "night" | "paper";
  children?: React.ReactNode;
}) {
  const colour = tone === "paper" ? "border-ink-500 text-ink-500" : "border-mist-400 text-mist-400";
  return (
    <span
      className={`label inline-flex h-6 items-center whitespace-nowrap rounded-pill border border-dashed px-2 text-[12px] tracking-[0.06em] ${colour} ${className}`}
    >
      {children}
    </span>
  );
}
