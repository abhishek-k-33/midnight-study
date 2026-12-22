import { compileMDX } from "next-mdx-remote/rsc";
import { mdxError } from "@/lib/content/casestudy";

type MDXComponents = NonNullable<Parameters<typeof compileMDX>[0]["components"]>;

/**
 * Renders an About chapter's MDX body on the server (no client JS), on cream paper:
 * the Study's books and the open book on "/". The case-study components live in
 * components/book/BookMdx. A compile error names the content file.
 */
const paper: MDXComponents = {
  p: (props) => <p className="mb-[0.9em] last:mb-0" {...props} />,
  em: (props) => <em className="text-ink-700" {...props} />,
  strong: (props) => <strong className="font-semibold text-ink-900" {...props} />,
  a: (props) => <a className="link-paper" {...props} />,
};

export async function Mdx({ source, file }: { source: string; file: string }) {
  try {
    const { content } = await compileMDX({ source, components: paper });
    return content;
  } catch (err) {
    throw mdxError(file, err);
  }
}
