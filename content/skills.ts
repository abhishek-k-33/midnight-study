import type { SkillInput } from "@/lib/content/schemas";

/**
 * Skills as "languages I speak" (CEFR A1–C2 + Native), in the four groups of
 * Abhishek's résumé. The list is real (from the résumé); the LEVELS are
 * suggestions based on the projects on the board, so every skill keeps
 * `placeholder: true` ("to confirm") until Abhishek sets the honest level.
 * A skill's "proof" (projects that use it) is computed from project `stack`s,
 * by name or alias.
 *
 * Left out to keep the cards short: Java, C++, HTML, TensorFlow / Keras,
 * transfer learning, NumPy / Pandas, CNNs (shown through PyTorch), responsive
 * and motion design, SVG illustration, Express (an alias of Node.js), Git, Vercel.
 */
export const skills = [
  // Languages
  { name: "JavaScript", level: "Native", group: "Languages", placeholder: true },
  { name: "TypeScript", level: "C1", group: "Languages", placeholder: true },
  { name: "Python", level: "B2", group: "Languages", placeholder: true },
  { name: "SQL", level: "B1", group: "Languages", aliases: ["SQLite", "PostgreSQL"], placeholder: true },

  // Frontend & design
  { name: "React", level: "C1", group: "Frontend & design", aliases: ["React 19"], placeholder: true },
  { name: "Next.js", level: "B2", group: "Frontend & design", placeholder: true },
  {
    name: "CSS",
    level: "C1",
    group: "Frontend & design",
    aliases: ["Tailwind CSS", "Tailwind"],
    placeholder: true,
  },
  {
    name: "Design systems",
    level: "B2",
    group: "Frontend & design",
    aliases: ["Design tokens"],
    placeholder: true,
  },
  { name: "Accessibility", level: "B2", group: "Frontend & design", aliases: ["WCAG AA"], placeholder: true },
  { name: "i18n", level: "B1", group: "Frontend & design", aliases: ["next-intl"], placeholder: true },

  // AI & vision
  { name: "PyTorch", level: "B1", group: "AI & vision", placeholder: true },
  { name: "OpenCV", level: "B1", group: "AI & vision", placeholder: true },
  { name: "scikit-learn", level: "A2", group: "AI & vision", placeholder: true },
  { name: "Streamlit", level: "B1", group: "AI & vision", placeholder: true },

  // Backend & tools
  { name: "Node.js", level: "B2", group: "Backend & tools", aliases: ["Express"], placeholder: true },
  {
    name: "PostgreSQL",
    level: "B1",
    group: "Backend & tools",
    aliases: ["Postgres", "Supabase"],
    placeholder: true,
  },
  { name: "Playwright", level: "C1", group: "Backend & tools", placeholder: true },
  {
    name: "Automated testing",
    level: "B2",
    group: "Backend & tools",
    aliases: ["Vitest", "pytest", "Playwright"],
    placeholder: true,
  },
  { name: "GitHub Actions", level: "B2", group: "Backend & tools", placeholder: true },
  { name: "Docker", level: "B1", group: "Backend & tools", placeholder: true },
] satisfies SkillInput[];
