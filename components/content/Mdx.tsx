import { MDXRemote } from "next-mdx-remote/rsc";
import type { ComponentProps } from "react";

type MDXComponents = NonNullable<ComponentProps<typeof MDXRemote>["components"]>;

/**
 * Renders an MDX body on the server (no client JS). Styling for the plain
 * night context of /quick; the chess-book components arrive in milestone 3.
 */
const night: MDXComponents = {
  p: (props) => <p className="mb-4 last:mb-0" {...props} />,
  em: (props) => <em className="text-cream-100" {...props} />,
  strong: (props) => <strong className="font-semibold text-cream-100" {...props} />,
  a: (props) => <a className="link-night" {...props} />,
};

export function Mdx({ source }: { source: string }) {
  return <MDXRemote source={source} components={night} />;
}
