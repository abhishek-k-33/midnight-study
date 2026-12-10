import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { splitFrontmatter } from "./frontmatter";

/**
 * Slugs of the projects that have a case study, read straight from the files
 * with the same frontmatter parser as loadContent (so a BOM, a trailing comment
 * or `caseStudy: True` read the same in both). No aliases and no zod here:
 * next.config.ts imports this. A file that does not parse is skipped (loadContent
 * reports it); a test keeps the two lists equal.
 */
export function caseStudySlugs(root = path.join(process.cwd(), "content")): string[] {
  const dir = path.join(root, "projects");
  return readdirSync(dir)
    .filter((n) => n.endsWith(".mdx"))
    .filter((n) => {
      try {
        const { data } = splitFrontmatter(readFileSync(path.join(dir, n), "utf8"));
        return (data as { caseStudy?: unknown }).caseStudy === true;
      } catch {
        return false;
      }
    })
    .map((n) => n.slice(0, -".mdx".length))
    .sort();
}
