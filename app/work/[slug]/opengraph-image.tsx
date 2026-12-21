import { getContent, resultText } from "@/lib/content";
import { gameImage, ogSummary } from "@/lib/og/images";

/**
 * Share image per case study: its page of the book (title, one plain sentence,
 * the kind of project and its status) under the lamp. One PNG per case study,
 * prerendered at build time from the same list as the page's generateStaticParams (the metadata route
 * re-exports this file's named exports, generateStaticParams included).
 */
export const alt =
  "A case study from Abhishek Kushwah's portfolio, shown as a page of a book under a desk lamp";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const games = () => getContent().projects.filter((p) => p.meta.caseStudy);

export function generateStaticParams() {
  return games().map((p) => ({ slug: p.meta.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = games().find((g) => g.meta.slug === slug);
  if (!p) return new Response("Not found", { status: 404 });
  return gameImage({
    title: p.meta.title,
    gameNo: p.meta.gameNo,
    summary: ogSummary(p.meta.summary),
    piece: p.meta.piece,
    status: resultText(p),
    year: p.meta.year,
  });
}
