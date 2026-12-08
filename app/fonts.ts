import { Fraunces, IBM_Plex_Mono, Instrument_Sans, Kalam, Newsreader } from "next/font/google";

/**
 * Self-hosted fonts (DESIGN.md §3.1, §10.2).
 * Preloaded: Fraunces + Instrument Sans only (first view, hero headline).
 * Others: font-display swap, not preloaded.
 */

export const fraunces = Fraunces({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz", "SOFT"],
  display: "swap",
  variable: "--ff-fraunces",
});

export const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--ff-instrument",
});

export const newsreader = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  display: "swap",
  preload: false,
  variable: "--ff-newsreader",
});

export const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  preload: false,
  variable: "--ff-plex-mono",
});

export const kalam = Kalam({
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
  preload: false,
  variable: "--ff-hand",
});

export const fontVariables = [fraunces, instrumentSans, newsreader, plexMono, kalam]
  .map((f) => f.variable)
  .join(" ");
