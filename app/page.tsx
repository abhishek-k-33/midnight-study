import type { Metadata } from "next";
import { KeepPlace } from "@/components/chrome/KeepPlace";
import { OldHashLinks } from "@/components/chrome/OldHashLinks";
import { SkipLink } from "@/components/chrome/SkipLink";
import { AboutBook } from "@/components/home/AboutBook";
import { ContactLetter } from "@/components/home/ContactLetter";
import { HomeFooter } from "@/components/home/HomeFooter";
import { HomeHeader } from "@/components/home/HomeHeader";
import { HomeHero } from "@/components/home/HomeHero";
import { HowSheet } from "@/components/home/HowSheet";
import { Projects } from "@/components/home/Projects";
import { SkillFlow } from "@/components/home/SkillFlow";
import { getContent } from "@/lib/content";
import { getReading } from "@/lib/db/reading";
import { pageMetadata } from "@/lib/seo";

/** The default title and description (root layout), plus this page's canonical URL. */
export const metadata: Metadata = pageMetadata({ path: "/" });

/**
 * "/": the plain portfolio (design/plain/SPEC.md, DESIGN.md §5.13), the calm hallway
 * outside the Midnight Study, which lives at /study. Every section is an object on the
 * night page: cards, a sheet, a tray, a book, a letter.
 *
 * Ids keep their `q-` prefix: the router may keep /study mounted beside this page
 * (Activity), and the Study uses the bare ids. The words are for people who do not
 * play chess and may not be technical.
 */
export default async function Home() {
  const { site, projects, about, skills } = getContent();
  // the database when there is one, else content/reading.ts
  const reading = await getReading();

  return (
    <div className="home">
      <SkipLink target="q-content" />
      {/* old room links (/#work, /#about, …) land on the matching q- section */}
      <OldHashLinks />
      <KeepPlace path="/" />
      <div className="lamp home__lamp" aria-hidden="true" />
      <HomeHeader site={site} />
      <main id="q-content" tabIndex={-1} className="home-main print-ink">
        <HomeHero site={site} />
        <Projects projects={projects} />
        <HowSheet />
        <SkillFlow skills={skills} />
        <AboutBook name={site.name} about={about} projects={projects} reading={reading} />
        <ContactLetter site={site} />
      </main>
      <HomeFooter site={site} />
    </div>
  );
}
