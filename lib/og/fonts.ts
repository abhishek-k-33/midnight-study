import { readFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * Fonts for the share images (ImageResponse reads ttf / otf / woff, not the
 * woff2 that next/font serves). Static instances from Google Fonts, cut to
 * Latin with fontTools (~140 KB for all four, well under ImageResponse's
 * 500 KB bundle limit); licence in assets/fonts/OFL.txt.
 * Read once at module scope, as the docs show (image-response.md § Custom fonts):
 * the files never change, so the images still prerender at build time.
 */
const dir = join(process.cwd(), "assets/fonts");
const [frauncesSemiBold, frauncesItalic, instrumentSans, plexMono] = await Promise.all([
  readFile(join(dir, "Fraunces-144pt-SemiBold.ttf")),
  readFile(join(dir, "Fraunces-144pt-Italic.ttf")),
  readFile(join(dir, "InstrumentSans-Medium.ttf")),
  readFile(join(dir, "IBMPlexMono-Medium.ttf")),
]);

export const OG_FONTS = [
  { name: "Fraunces", data: frauncesSemiBold, weight: 600, style: "normal" },
  { name: "Fraunces", data: frauncesItalic, weight: 400, style: "italic" },
  { name: "Instrument Sans", data: instrumentSans, weight: 500, style: "normal" },
  { name: "IBM Plex Mono", data: plexMono, weight: 500, style: "normal" },
] as const;
