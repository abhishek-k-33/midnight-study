import { CopyEmail } from "@/components/chrome/CopyEmail";
import { ArrowUpRight, FileText } from "@/components/icons";
import { publicFileKB } from "@/lib/content/resume";
import type { Site } from "@/lib/content/schemas";

/** The handle at the end of a profile URL (the row's label names the site). */
const handle = (url: string) => url.replace(/\/$/, "").split("/").pop() ?? url;

/**
 * The short list under the contact form (DESIGN.md §5.11): email with Copy,
 * GitHub, LinkedIn, LeetCode and the résumé ("PDF · 8 KB", its size read
 * from /public when the page is built). The résumé row is left out while
 * site.resumeUrl is null.
 */
export function ContactLinks({ site }: { site: Site }) {
  const kb = publicFileKB(site.resumeUrl);
  const ext = [
    { label: "GitHub", href: site.github },
    { label: "LinkedIn", href: site.linkedin },
    { label: "LeetCode", href: site.leetcode },
  ].filter((l): l is { label: string; href: string } => !!l.href);
  return (
    <ul className="contact-links" aria-label="Other ways to reach me">
      <li className="contact-links__row">
        <span className="contact-links__label label">Email</span>
        <span className="contact-links__val">
          <a href={`mailto:${site.email}`} className="link-night contact-links__mail">
            {site.email}
          </a>
          <CopyEmail email={site.email} className="contact-copy" addressClassName="sr-only" copyLabel="Copy" />
        </span>
      </li>
      {ext.map((l) => (
        <li key={l.label} className="contact-links__row">
          <span className="contact-links__label label">{l.label}</span>
          <a href={l.href} className="link-night contact-links__val" rel="me noopener" target="_blank">
            {handle(l.href)}
            <span className="sr-only"> on {l.label}</span>
            <ArrowUpRight aria-hidden="true" className="size-4" />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </li>
      ))}
      {site.resumeUrl && (
        <li className="contact-links__row">
          <span className="contact-links__label label">Résumé</span>
          <a href={site.resumeUrl} className="link-night contact-links__val">
            <FileText aria-hidden="true" className="size-4" />
            Résumé · PDF{kb ? ` · ${kb} KB` : ""}
          </a>
        </li>
      )}
    </ul>
  );
}
