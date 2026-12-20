import "server-only";
import { statSync } from "node:fs";
import path from "node:path";

/**
 * Size of a file in /public, in whole KB (at least 1), or null if it is not
 * there. The pages are static, so this runs at build time.
 */
export function publicFileKB(url: string | null): number | null {
  if (!url || !url.startsWith("/")) return null;
  try {
    const size = statSync(path.join(process.cwd(), "public", url)).size;
    return Math.max(1, Math.round(size / 1024));
  } catch {
    return null;
  }
}
