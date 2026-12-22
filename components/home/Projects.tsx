import { PassageLink } from "@/components/chrome/PassageLink";
import type { Project } from "@/lib/content";
import { ProjectCard } from "./ProjectCard";
import { SectionHead } from "./SectionHead";

/** 01: paper cards straight on the night page, wide and narrow by turns (7/5, then 5/7). */
export function Projects({ projects }: { projects: Project[] }) {
  return (
    <section id="q-work" tabIndex={-1} aria-labelledby="q-work-title" className="frame home-work">
      <SectionHead
        n={1}
        kicker="Work"
        id="q-work-title"
        title="Projects."
        sub="What I’ve built, in plain words."
      >
        For each one: what it does, what my part was, and the tools I used. The case study tells the full
        story.
      </SectionHead>
      <ol className="home-cards">
        {projects.map((p, i) => (
          <ProjectCard key={p.meta.slug} project={p} n={i + 1} wide={i % 4 === 0 || i % 4 === 3} />
        ))}
      </ol>
      <p className="home-work__more no-print">
        Prefer pictures?{" "}
        <PassageLink href="/study#work" className="link-night">
          See these projects in the Midnight Study <span aria-hidden="true">→</span>
        </PassageLink>
      </p>
    </section>
  );
}
