import { Header } from "@/components/chrome/Header";
import { KeepPlace } from "@/components/chrome/KeepPlace";
import { RememberStudy } from "@/components/chrome/RememberStudy";
import { SkipLink } from "@/components/chrome/SkipLink";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { Room } from "@/components/room/Room";
import { getContent } from "@/lib/content";
import { getReading } from "@/lib/db/reading";
import { pageMetadata } from "@/lib/seo";

/** "The Midnight Study" (the root template adds the name), with its own canonical URL. */
export const metadata = pageMetadata({
  path: "/study",
  title: "The Midnight Study",
  description:
    "The Midnight Study: Abhishek Kushwah's portfolio as a lamp-lit night room: projects, a bookshelf of chapters, skills and Mero the black cat.",
});

/**
 * /study: the room (DESIGN.md §4.4) — one world, seven scenes, camera on desktop,
 * vertical walk on phones, a static page under reduced motion (milestone 2).
 * Contact (step 8) holds the real form; it posts back to this page ("/" has its own).
 * The "Now reading" book comes from `getReading()` ("use cache", so it stays in
 * the static shell); without a database it is content/reading.ts, as before.
 */
export default async function Study() {
  const { site, projects, about, skills } = getContent();
  const reading = await getReading();
  return (
    <MotionProvider>
      <RememberStudy />
      <KeepPlace path="/study" />
      <SkipLink />
      <Header name={site.name} monogram={site.monogram} email={site.email} resumeUrl={site.resumeUrl} />

      <main id="content" tabIndex={-1} className="outline-none">
        <Room site={site} projects={projects} about={about} reading={reading} skills={skills} />
      </main>

      <footer className="frame">
        <div className="flex flex-col gap-6 py-10 md:flex-row md:items-center md:justify-between">
          <p className="label text-mist-400">
            © 2026 {site.name} <span aria-hidden="true">·</span> The Midnight Study
          </p>
          <p className="font-hand text-hand text-cream-100" style={{ rotate: "-2deg" }}>
            Mero says goodnight.
          </p>
        </div>
      </footer>
    </MotionProvider>
  );
}
