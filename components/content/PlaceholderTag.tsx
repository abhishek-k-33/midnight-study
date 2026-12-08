/** Visible marker for example content that must be replaced before launch. */
export function PlaceholderTag({ className = "" }: { className?: string }) {
  return (
    <span
      className={`label inline-flex h-6 items-center rounded-pill border border-dashed border-mist-400 px-2 text-[12px] tracking-[0.06em] text-mist-400 ${className}`}
    >
      Placeholder
    </span>
  );
}
