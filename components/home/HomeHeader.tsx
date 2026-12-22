import Link from "next/link";
import { MeroAvatar } from "@/components/cat/MeroAvatar";
import { FileText } from "@/components/icons";
import type { Site } from "@/lib/content/schemas";
import { HomeMenu } from "./HomeMenu";
import { HomeNav } from "./HomeNav";
import { ViewSwitch } from "./ViewSwitch";

/**
 * The header of "/" (design/plain/SPEC.md §4.10): the Study's glass pill, but still.
 * It sticks to the top, never hides, and has no pointer or scroll script; the links'
 * highlight is a plain ink fill.
 */
export function HomeHeader({ site }: { site: Site }) {
  return (
    <header className="home-header no-print">
      <div className="glass home-glass">
        <div className="glass__board home-glass__board" aria-hidden="true">
          <i />
        </div>
        <Link href="/" className="glass__chip home-logo" aria-label={`${site.monogram}, ${site.name}, home`}>
          <span className="glass__avatar home-logo__face">
            <MeroAvatar />
          </span>
          <span aria-hidden="true" className="glass__mono home-logo__mono">
            {site.monogram}
          </span>
        </Link>
        <HomeNav />
        {site.resumeUrl && (
          <a href={site.resumeUrl} className="home-resume">
            <FileText aria-hidden="true" className="size-5" />
            Résumé
          </a>
        )}
        <ViewSwitch />
        <HomeMenu resumeUrl={site.resumeUrl} />
      </div>
    </header>
  );
}
