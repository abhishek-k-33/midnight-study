import type { Metadata, Viewport } from "next";
import { fontVariables } from "./fonts";
import { SITE_URL } from "@/lib/site-url";
import "./globals.css";

export const metadata: Metadata = {
  // absolute canonical / og:url only where the real origin is known (lib/site-url.ts)
  metadataBase: SITE_URL,
  title: {
    default: "Abhishek Kushwah — Full-stack developer, design-first",
    template: "%s · Abhishek Kushwah",
  },
  description:
    "Portfolio of Abhishek Kushwah, a design-first full-stack developer. I listen first, design what you need, build it end to end with React, Next.js and Postgres, and ship it.",
  authors: [{ name: "Abhishek Kushwah", url: "https://github.com/abhishek-k-33" }],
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
