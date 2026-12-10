import { Newsreader } from "next/font/google";

/**
 * The chess book is set in Newsreader (DESIGN.md §3.1), so on these pages it is
 * the LCP text: preload it here only (the room keeps it lazy, §10.2). Same
 * family, settings and CSS variable as app/fonts.ts; `.book-face` re-points
 * --font-book at it (a custom property resolves where it is declared).
 */
const bookFace = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  display: "swap",
  preload: true,
  variable: "--ff-newsreader",
});

export default function WorkLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${bookFace.variable} book-face`}>{children}</div>;
}
