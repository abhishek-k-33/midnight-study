import { parse } from "yaml";

const FRONTMATTER_RE = /^---\r?\n([\s\S]*?)(?:\r?\n)?---(?:\r?\n|$)/;

/**
 * Split an MDX file into YAML frontmatter (parsed, unvalidated) and body.
 * `line` is the file line the body starts on, so body checks can report file lines.
 */
export function splitFrontmatter(raw: string): { data: unknown; body: string; line: number } {
  const source = raw.replace(/^\uFEFF/, "");
  const match = FRONTMATTER_RE.exec(source);
  if (!match) throw new Error("missing YAML frontmatter (the file must start with ---)");
  let data: unknown;
  try {
    data = parse(match[1]) ?? {};
  } catch (err) {
    throw new Error(`invalid YAML frontmatter: ${(err as Error).message}`);
  }
  if (data === null || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("frontmatter must be a YAML mapping (key: value)");
  }
  // "---\na: 1\n---\n" has 3 newlines: the body starts on line 4
  const line = match[0].split("\n").length;
  return { data, body: source.slice(match[0].length), line };
}
