import "server-only";
import path from "node:path";
import { site } from "@/content/site";
import { reading } from "@/content/reading";
import { skills } from "@/content/skills";
import { loadContent, type Content } from "./collect";

export type { AboutChapter, Content, Project } from "./collect";
export * from "./schemas";
export * from "./derive";

let cache: Content | undefined;

/**
 * All site content, validated. Throws during `next build` (static render) if
 * anything is invalid, so bad content never ships.
 */
export function getContent(): Content {
  const load = () => loadContent(path.join(process.cwd(), "content"), { skills, site, reading });
  // Re-read on every request in dev so content edits show up; memoise in production.
  if (process.env.NODE_ENV !== "production") return load();
  cache ??= load();
  return cache;
}
export * from "./casestudy";
export * from "./game-ids";
