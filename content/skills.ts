import type { SkillInput } from "@/lib/content/schemas";

/**
 * Skills as "languages I speak" (CEFR A1–C2 + Native).
 * PLACEHOLDER: levels are examples (the first three come from the brief);
 * Abhishek confirms the honest levels before launch.
 * A skill's "proof" (projects that use it) is computed from project `stack`s.
 */
export const skills = [
  { name: "JavaScript", level: "Native", group: "Languages", placeholder: true },
  { name: "TypeScript", level: "C1", group: "Languages", placeholder: true },
  { name: "Rust", level: "A1", group: "Languages", placeholder: true },
  { name: "React", level: "C1", group: "Frontend", placeholder: true },
  { name: "Next.js", level: "B2", group: "Frontend", placeholder: true },
  { name: "CSS", level: "C1", group: "Frontend", aliases: ["Tailwind CSS"], placeholder: true },
  { name: "Node.js", level: "B2", group: "Backend & data", placeholder: true },
  { name: "PostgreSQL", level: "B1", group: "Backend & data", aliases: ["Postgres"], placeholder: true },
  { name: "Playwright", level: "B2", group: "Tools", placeholder: true },
  { name: "Docker", level: "B1", group: "Tools", placeholder: true },
  { name: "GitHub Actions", level: "B2", group: "Tools", placeholder: true },
] satisfies SkillInput[];
