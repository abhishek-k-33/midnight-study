import type { ReactNode } from "react";

/** A section's title: number and kicker, two-tone heading, and an optional line on the right. */
export function SectionHead({
  n,
  kicker,
  id,
  title,
  sub,
  children,
}: {
  n: number;
  kicker: string;
  /** the heading's id (the section is labelled by it) */
  id: string;
  title: string;
  sub: string;
  children?: ReactNode;
}) {
  return (
    <div className="home-head">
      <div>
        <p className="home-kicker" aria-hidden="true">
          {String(n).padStart(2, "0")} — {kicker}
        </p>
        <h2 id={id} className="home-h2">
          {title} <span className="home-h2__sub">{sub}</span>
        </h2>
      </div>
      {children && <p className="home-head__intro">{children}</p>}
    </div>
  );
}
