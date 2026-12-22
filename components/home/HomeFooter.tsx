import { HashLink } from "@/components/chrome/HashLink";
import { PassageLink } from "@/components/chrome/PassageLink";
import { ArrowRight, ArrowUp } from "@/components/icons";
import type { Site } from "@/lib/content/schemas";

/** Static page: a constant year keeps it prerenderable. */
const YEAR = 2026;

export function HomeFooter({ site }: { site: Site }) {
  return (
    <footer className="frame home-footer no-print">
      <div className="home-footer__row">
        <div>
          <p className="home-footer__line">
            Thanks for reading. <em>The study light is still on.</em>
          </p>
          <ul className="home-footer__small">
            <li>
              © {YEAR} {site.name}
            </li>
            <li>
              <HashLink target="q-content" className="home-footer__link">
                Back to top <ArrowUp className="size-4" />
              </HashLink>
            </li>
            {site.resumeUrl && (
              <li>
                <a href={site.resumeUrl} className="home-footer__link">
                  Résumé (PDF)
                </a>
              </li>
            )}
          </ul>
        </div>
        <PassageLink href="/study" className="home-footer__study">
          Step into the Midnight Study
          <span className="home-go" aria-hidden="true">
            <ArrowRight />
          </span>
        </PassageLink>
      </div>
    </footer>
  );
}
