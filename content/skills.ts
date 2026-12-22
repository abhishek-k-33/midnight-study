import type { SkillInput } from "@/lib/content/schemas";

/**
 * Skills as "languages I speak" (CEFR A1–C2 + Native), in the four groups of
 * Abhishek's résumé. The list is real (from the résumé) and the levels were
 * confirmed by Abhishek (2026-12-21). A new skill can carry `placeholder: true`
 * ("to confirm") until its level is set.
 * A skill's "proof" (projects that use it) is computed from project `stack`s,
 * by name or alias.
 *
 * Left out to keep the cards short: Java, C++, HTML, TensorFlow / Keras,
 * transfer learning, NumPy / Pandas, CNNs (shown through PyTorch), responsive
 * and motion design, SVG illustration, Express (an alias of Node.js), Git, Vercel.
 */
export const skills = [
  // Languages
  { name: "JavaScript", level: "Native", group: "Languages" },
  { name: "TypeScript", level: "C1", group: "Languages" },
  { name: "Python", level: "B2", group: "Languages" },
  { name: "SQL", level: "B1", group: "Languages", aliases: ["SQLite", "PostgreSQL"] },

  // Frontend & design
  { name: "React", level: "C1", group: "Frontend & design", aliases: ["React 19"] },
  { name: "Next.js", level: "B2", group: "Frontend & design" },
  {
    name: "CSS",
    level: "C1",
    group: "Frontend & design",
    aliases: ["Tailwind CSS", "Tailwind"],
    plus: "Tailwind",
  },
  {
    name: "Design systems",
    level: "B2",
    group: "Frontend & design",
    aliases: ["Design tokens"],
  },
  { name: "Accessibility", level: "B2", group: "Frontend & design", aliases: ["WCAG AA"] },
  { name: "i18n", level: "B1", group: "Frontend & design", aliases: ["next-intl"] },

  // AI & vision
  { name: "PyTorch", level: "B1", group: "AI & vision" },
  { name: "OpenCV", level: "B1", group: "AI & vision" },
  { name: "scikit-learn", level: "A2", group: "AI & vision" },
  { name: "Streamlit", level: "B1", group: "AI & vision" },

  // Backend & tools
  { name: "Node.js", level: "B2", group: "Backend & tools", aliases: ["Express"] },
  {
    name: "PostgreSQL",
    level: "B1",
    group: "Backend & tools",
    aliases: ["Postgres", "Supabase"],
  },
  { name: "Playwright", level: "C1", group: "Backend & tools" },
  {
    name: "Automated testing",
    level: "B2",
    group: "Backend & tools",
    aliases: ["Vitest", "pytest", "Playwright"],
  },
  { name: "GitHub Actions", level: "B2", group: "Backend & tools" },
  { name: "Docker", level: "B1", group: "Backend & tools" },
] satisfies SkillInput[];
