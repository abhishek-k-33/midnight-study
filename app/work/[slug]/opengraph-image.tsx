import { getContent, resultText } from "@/lib/content";
import { gameImage } from "@/lib/og/images";

/**
 * Share image per case study: its page of the chess book (title, opening,
 * piece and result) under the lamp. One PNG per game, prerendered at build time
 * from the same list as the page's generateStaticParams (the metadata route
 * re-exports this file's named exports, generateStaticParams included).
 */
export const alt =
  "A case study from Abhishek Kushwah's portfolio, shown as a page of an annotated chess book";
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
    opening: p.meta.opening,
    piece: p.meta.piece,
    result: resultText(p),
    year: p.meta.year,
  });
}
