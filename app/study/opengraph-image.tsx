import { siteImage } from "@/lib/og/images";

/**
 * The site's share image again, colocated: /study sets its own `openGraph`,
 * which would otherwise drop the image inherited from the root
 * (opengraph-image.md § An inherited image disappears).
 */
export const alt =
  "Abhishek Kushwah, full-stack developer, design-first: a lamp-lit night study with Mero the black cat";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return siteImage();
}
