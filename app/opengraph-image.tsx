import { siteImage } from "@/lib/og/images";

/**
 * Share image for / (and every route without its own): the night study, the
 * name and role, the lamp and Mero (lib/og/images.tsx). No request data, so it
 * is prerendered at build time (opengraph-image.md § Generate images using code).
 * Twitter uses it too: with no twitter-image file, twitter:image falls back to
 * the resolved Open Graph image.
 */
export const alt =
  "Abhishek Kushwah, full-stack developer, design-first: a lamp-lit night study with Mero the black cat";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return siteImage();
}
