import { compileMDX } from "next-mdx-remote/rsc";
import { mdxError } from "@/lib/content/casestudy";

type MDXComponents = NonNullable<Parameters<typeof compileMDX>[0]["components"]>;

/**
 * Renders an MDX body on the server (no client JS), styled for the plain night
 * context of /quick. The chess-book components live in components/book/BookMdx.
 * A compile error names the content file.
 */
const night: MDXComponents = {
  p: (props) => <p className="mb-4 last:mb-0" {...props} />,
  em: (props) => <em className="text-cream-100" {...props} />,
  strong: (props) => <strong className="font-semibold text-cream-100" {...props} />,
  a: (props) => <a className="link-night" {...props} />,
};

/** On cream paper (the About books): ink text, fountain-pen blue links (§2.2). */
const paper: MDXComponents = {
  p: (props) => <p className="mb-[0.9em] last:mb-0" {...props} />,
  em: (props) => <em className="text-ink-700" {...props} />,
  strong: (props) => <strong className="font-semibold text-ink-900" {...props} />,
  a: (props) => <a className="link-paper" {...props} />,
};

export async function Mdx({
  source,
  file,
  tone = "night",
}: {
  source: string;
  file: string;
  tone?: "night" | "paper";
}) {
  try {
    const { content } = await compileMDX({ source, components: tone === "paper" ? paper : night });
    return content;
  } catch (err) {
    throw mdxError(file, err);
  }
}
