import { CopyEmail } from "@/components/chrome/CopyEmail";
import { HashLink } from "@/components/chrome/HashLink";
import { ArrowDown, ArrowUpRight, Download, Mail } from "@/components/icons";
import type { Site } from "@/lib/content/schemas";
import { roleLine, statementPhrases } from "@/lib/home/view";
import { StudyDoor } from "./StudyDoor";

/** The first screen: who, what, the two buttons, how to reach me, and the door to the Study. */
export function HomeHero({ site }: { site: Site }) {
  const profiles = [
    { label: "LinkedIn", href: site.linkedin },
    { label: "GitHub", href: site.github },
  ].filter((p): p is { label: string; href: string } => !!p.href);
  return (
    <section aria-labelledby="q-intro-title" className="frame home-hero">
      <div className="home-hero__text">
        <p className="label home-hero__degree">{site.degree}</p>
        <h1 id="q-intro-title" className="home-h1">
          {site.name} <span className="home-h1__role">{roleLine(site.role)}</span>
        </h1>
        <p className="home-lede">
          {statementPhrases(site.statement).map((p, i) =>
            p.strong ? <strong key={i}>{p.text}</strong> : p.text,
          )}
        </p>
        <div className="home-actions home-rise no-print">
          {site.resumeUrl && (
            <a href={site.resumeUrl} className="pill pill--amber home-actions__pill">
              <Download className="size-5" />
              Résumé <small className="home-actions__type">PDF</small>
            </a>
          )}
          <HashLink target="q-work" className="pill home-actions__pill">
            See my work
            <ArrowDown className="nudge nudge-down size-5" />
          </HashLink>
          <p className="home-note">
            {site.headline.statement} {site.headline.followUp}
          </p>
        </div>
        <ul className="home-reach home-rise" aria-label="Contact">
          <li>
            <a href={`mailto:${site.email}`} className="home-reach__link">
              <Mail className="size-5" />
              <span className="home-reach__word">Email</span>
              <span className="home-reach__address">{site.email}</span>
            </a>
            <CopyEmail
              email={site.email}
              className="copy-quiet home-reach__copy"
              addressClassName="sr-only"
            />
          </li>
          {profiles.map((p) => (
            <li key={p.label}>
              <a href={p.href} className="home-reach__link" rel="me noopener" target="_blank">
                <ArrowUpRight className="size-5" />
                <span>{p.label}</span>
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      <StudyDoor />
    </section>
  );
}
