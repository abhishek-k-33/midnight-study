import type { Metadata, Viewport } from "next";
import { fontVariables } from "./fonts";
import { SITE_URL } from "@/lib/site-url";
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE, SITE_NAME, shareDefaults } from "@/lib/seo";
import "./globals.css";

/**
 * Site-wide metadata. No canonical / og:url here: those are per page
 * (lib/seo.ts pageMetadata), or every child (404, /admin) would inherit "/".
 * The share image comes from app/opengraph-image.tsx (inherited by child routes).
 */
export const metadata: Metadata = {
  // relative canonicals, og:url and image URLs resolve against it (lib/site-url.ts)
  metadataBase: SITE_URL,
  title: {
    default: DEFAULT_TITLE,
    template: "%s · Abhishek Kushwah",
  },
  description: DEFAULT_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: "Abhishek Kushwah", url: "https://github.com/abhishek-k-33" }],
  creator: "Abhishek Kushwah",
  ...shareDefaults(),
};

export const viewport: Viewport = {
  themeColor: "#0D1326",
  colorScheme: "dark",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={fontVariables}>
      <body>{children}</body>
    </html>
  );
}
