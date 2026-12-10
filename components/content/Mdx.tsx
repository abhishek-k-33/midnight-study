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

export async function Mdx({ source, file }: { source: string; file: string }) {
  try {
    const { content } = await compileMDX({ source, components: night });
    return content;
  } catch (err) {
    throw mdxError(file, err);
  }
}
