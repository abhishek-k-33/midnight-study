import type { SiteInput } from "@/lib/content/schemas";

/**
 * Site-wide copy. Validated with zod at build time (lib/content).
 * PLACEHOLDERS: `email` and `resumeUrl` are not real yet (see `placeholder`).
 */
export const site = {
  name: "Abhishek Kushwah",
  monogram: "AK",
  role: "Full-stack developer, design-first",
  headline: {
    statement: "Your site, my style,",
    followUp: "and code that goes the extra mile.",
  },
  subline: "Abhishek Kushwah · full-stack developer, design-first.",
  statement: [
    { kind: "text", text: "I " },
    { kind: "key", text: "listen", icon: "listen" },
    { kind: "text", text: " first, " },
    { kind: "key", text: "design", icon: "design" },
    { kind: "text", text: " what you need, " },
    { kind: "key", text: "build", icon: "build" },
    { kind: "text", text: " it end to end with " },
    { kind: "tech", text: "React" },
    { kind: "text", text: " " },
    { kind: "tech", text: "Next.js" },
    { kind: "text", text: " " },
    { kind: "tech", text: "Postgres" },
    { kind: "text", text: ", and " },
    { kind: "key", text: "ship", icon: "ship" },
    { kind: "text", text: " it to real people." },
  ],
  // PLACEHOLDER: replace with the real address before launch.
  email: "hello@example.com",
  // PLACEHOLDER: set to "/resume.pdf" once the PDF is in /public.
  resumeUrl: null,
  github: "https://github.com/abhishek-k-33",
  linkedin: "https://www.linkedin.com/in/abhishek-kushwah-538174325/",
  leetcode: "https://leetcode.com/u/MiniMystical/",
  placeholder: { email: true, resume: true },
} satisfies SiteInput;
