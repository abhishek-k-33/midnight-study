import type { SiteInput } from "@/lib/content/schemas";

/**
 * Site-wide copy. Validated with zod at build time (lib/content).
 * `email` and `resumeUrl` are real (public résumé without phone, city or CGPA).
 */
export const site = {
  name: "Abhishek Kushwah",
  monogram: "AK",
  role: "Full-stack developer, design-first",
  degree: "B.Tech CSE · VIT · 2024–2028",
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
  email: "abhishekonwork33@gmail.com",
  resumeUrl: "/Abhishek_Kushwah_Resume.pdf",
  github: "https://github.com/abhishek-k-33",
  linkedin: "https://www.linkedin.com/in/abhishek-kushwah-538174325/",
  leetcode: "https://leetcode.com/u/MiniMystical/",
  placeholder: { email: false, resume: false },
} satisfies SiteInput;
