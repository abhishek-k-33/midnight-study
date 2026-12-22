import type { Metadata } from "next";
import { site } from "@/content/site";

/**
 * Shared SEO / share metadata. Next merges metadata shallowly: a page that sets
 * `openGraph` or `twitter` replaces the parent's whole object
 * (docs: generate-metadata.md § Merging), so every page builds both from here
 * and keeps the site name, locale and card type.
 *
 * Share images are NOT set here: each route has its own `opengraph-image.tsx`
 * file, and an explicit `images` field would override it (opengraph-image.md
 * § Precedence). Twitter falls back to the resolved Open Graph image.
 */

export const SITE_NAME = `${site.name} · The Midnight Study`;
export const DEFAULT_TITLE = `${site.name} — ${site.role}`;
export const DEFAULT_DESCRIPTION =
  "Abhishek Kushwah builds websites and web apps from first idea to launch: he listens, designs what you need, builds it with React, Next.js and Postgres, and puts it live for real people.";

/** The parts of a share card every page has, without a URL (layouts are inherited). */
export function shareDefaults(): Pick<Metadata, "openGraph" | "twitter"> {
  return {
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: "en_US",
      title: DEFAULT_TITLE,
      description: DEFAULT_DESCRIPTION,
    },
    twitter: { card: "summary_large_image", title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION },
  };
}

interface PageSeo {
  /** Path of the page, e.g. "/study"; becomes the canonical URL and og:url (via metadataBase). */
  path: string;
  /** Short title for <title> (the root template adds " · Abhishek Kushwah"); omit to keep the default. */
  title?: string;
  /** The full title for share cards (no template there); defaults to the short title + name. */
  shareTitle?: string;
  description?: string;
  type?: "website" | "article";
}

/** Metadata for one public, indexable page: canonical URL, Open Graph and Twitter card. */
export function pageMetadata({ path, title, shareTitle, description, type = "website" }: PageSeo): Metadata {
  const fullTitle = shareTitle ?? (title ? `${title} · ${site.name}` : DEFAULT_TITLE);
  const desc = description ?? DEFAULT_DESCRIPTION;
  return {
    ...(title && { title }),
    ...(description && { description }),
    alternates: { canonical: path },
    openGraph: {
      type,
      siteName: SITE_NAME,
      locale: "en_US",
      url: path,
      title: fullTitle,
      description: desc,
    },
    twitter: { card: "summary_large_image", title: fullTitle, description: desc },
  };
}
