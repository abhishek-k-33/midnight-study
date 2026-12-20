# The Midnight Study — Implementation Plan

Source of truth for *what* to build: [PORTFOLIO_BRIEF.md](PORTFOLIO_BRIEF.md) (v2). This file is *how* and *in what order*.
Things Abhishek must supply: [RESOURCES.md](RESOURCES.md).

## Goal
A design-first, scroll-driven portfolio set in a lamp-lit night study, with a cat guide, a chessboard of projects, live data and a tiny admin panel.
**Done =** live on Vercel, all sections working on desktop and mobile, live data with graceful fallbacks, Lighthouse mobile ≥ 90, axe clean, reviewed at 1440 / 768 / 375 px.

## Assumptions
- v2 brief: Projects in section 2, `/quick` page. (The music pill + Spotify popup was dropped on 2026-12-14: Abhishek's call, to keep the site focused and free of third-party players.)
- One developer (me + subagents), Abhishek reviews each milestone PR.
- Free tiers are enough (Vercel Hobby, Supabase Free, Resend Free).
- The site has no music (dropped 2026-12-14). The record player on the desk stays as a still drawing.
- Queen (biggest project) = the visual regression testing tool. No deadline: quality over speed.

## Tech stack
| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js (App Router) + TypeScript | Server rendering for content-first + SEO; static case-study pages |
| Styling | Tailwind CSS v4, tokens as CSS variables | Same tokens usable by the SVG art |
| Animation | GSAP + ScrollTrigger + Flip, Lenis | One animation system; GSAP is industry standard for scroll work |
| Cat | Hand-built SVG rig, one GSAP timeline per state | No illustrator needed; Rive later if real art arrives |
| Content | MDX in repo, validated with zod at build | Versioned, no CMS, bad content fails the build |
| Database + auth | Supabase (Postgres + GitHub login) | One service for both; only 6 small tables |
| Email | Resend | Simple API, free tier |
| Hosting / CI | Vercel (preview per PR) + GitHub Actions (lint, typecheck, Vitest, bundle size) | Zero-config deploys |
| Tests | Vitest (chess logic, content, live-data fallbacks), Playwright (screens, flows), axe | Matches the existing review workflow |

## Architecture

```
Browser ──> Next.js on Vercel
            ├─ /            room page  = server-rendered content + lazy client "scenes"
            ├─ /quick       same content components, no animation code
            ├─ /work/[slug] static case studies from MDX
            ├─ /admin       GitHub login, only my account
            └─ /api/…        live-data routes (cached at the CDN)
                    │
   server-only lib/live ──> Chess.com public API (no key) · Open Library covers
                    │            (on failure: last good value from DB)
                    └──> Supabase Postgres  ·  Resend (contact email)
```

**Key ideas**
1. **Content first.** `components/content/*` are server components with plain semantic HTML: the chessboard is a grid of real links, books are articles, the contact form works without JS. `/` and `/quick` share them.
2. **Room on top.** Each section loads its art and behaviour as a client "scene" when it gets near the screen. Scenes have fixed heights so nothing jumps.
3. **One motion brain.** A single `MotionProvider` sets up GSAP, Lenis and ScrollTrigger, with three modes: desktop camera, mobile vertical walk, reduced motion. A tiny store holds `activeSection`, `musicPlaying`, `sfxOn`, `idle`; the cat director listens to it.
4. **One live-data pattern.** `withSnapshot()`: fetch upstream (3 s timeout) → save last good value → on failure return it as "stale" → if nothing, show designed "empty" copy.
5. **Case-study MDX** gets chess-book components: `<Move n={12} mark="!">`, `<Lesson>`, `<Diagram caption>`, plus frontmatter `gameNo`, `result` (1-0 / ½-½ / 0-1).
6. **Chess is pure TypeScript** (`lib/chess`): board from project frontmatter, legal moves with blocking, build-time checks (one queen, unique squares, every piece has a move). Board is an ARIA grid with arrow-key navigation.

**Data model (Supabase, RLS on, no public access; server reads with service key)**
`live_snapshot` · `reading` (single row) · `contact_message` · `contact_attempt` (rate limit) · `admins`

**Folder layout**
```
app/  (room)/page.tsx · (room)/work/[slug] · quick · admin · auth/callback
components/  content/ room/ chess/ shelf/ skills/ player/ cat/ chrome/
lib/  content/ live/ chess/ motion/ db/
content/  projects/*.mdx · about/*.mdx · skills.ts
```

## Milestones
Each milestone = one branch + PR, preview deploy, `code-reviewer` before merge. Visual milestones also get `design-reviewer` + `qa-tester` at 1440 / 768 / 375.

| # | Milestone | Acceptance criteria | Agent(s) |
|---|---|---|---|
| D ✅ | **Design spec** (done 2026-12-06) | `DESIGN.md`: palette with contrast checks, type scale, spacing, illustration style rules, cat proportions, room layout sketches for desktop + mobile, motion principles | `ui-ux-designer` |
| 0 | **Foundation** | Repo, CI, Vercel live. Tokens + fonts. MDX loader + zod schemas + chess module with tests. `/quick` shows all placeholder content, Lighthouse ≥ 95 | `frontend-developer` |
| 1 ✅ | **Prototype: room + lamp + cat wakes** *(go / no-go gate; GO given 2026-12-08)* | Hero room SVG, lamp glow, cat rig asleep → wakes on scroll, camera push-in, two-tone headline + "See my work", engraving portrait on the wall, handwritten arrow notes. Abhishek approves the look before anything else is built | `frontend-developer`, `design-reviewer` |
| 2 ✅ | **Room shell + statement** (done 2026-12-09) | MotionProvider (3 modes), Lenis, all 7 sections as placeholder scenes, scroll-filled statement sentence with amber pills + paper labels, floating tokens in the lamp light, top bar, music pill stub, keyboard focus scrolls camera, no layout shift | `frontend-developer` |
| 3 ✅ | **Chessboard + case studies** (done 2026-12-10) | Pieces from MDX, legal-move highlights (hover / tap), keyboard grid, move + flip → `/work/[slug]` rendered as an annotated chess-book page (summary box, numbered moves with !/? marks, diagrams, typeset reveal, pinned side diagram that changes per move, handwritten margin notes, result-number "Final position"), back restores scroll, scoresheet placeholder, "All projects" list | `frontend-developer` |
| 3b ✅ | **How I Work (monitor)** (done 2026-12-10) | Pinned 5-step stepper (Listen → Think → Design & Code → Ship → Measure) drives the real Queen project on the desk monitor: sticky notes → crossed out → scan line wireframe→UI → deploy → result numbers with threads; 4 principle index cards; works as tabs by keyboard; static frames for reduced motion; stacked on mobile | `frontend-developer` |
| 4 ✅ | **Bookshelf** (done 2026-12-13) | Spines, slide-out, page-flip, engraving portrait in Origins, Esc/focus return, glowing Currently Reading book (placeholder) | `frontend-developer` |
| 5 ✅ | **Skills flashcards** (done 2026-12-14) | CEFR cards flip (click + keyboard), backs list projects computed from `stack`. As built: four **shingled** decks (one per group, index-card file: all 20 names visible, strips bring a card to the top; one toolbar tab stop per deck) seated on the drawn cork, project tokens + threads in the middle (camera); every card in a grid on phones (one per row) / tablets / reduced (4 across from 1024); fronts + proof without JS | `frontend-developer` |
| 6 ✗ | ~~Music popup~~ (**dropped 2026-12-14**) | Abhishek decided the site doesn't need music. Removed: the header music button and every Spotify part (popup, search, now playing). The desk record player stays as a still drawing. A design + plumbing plan existed and is archived outside the repo. | — |
| 7 | **Backend + live data** | Supabase tables + RLS, admin with GitHub login (only my GitHub id), Chess.com rating (public API, no key), reading (the language streak, planned here and as a sticky note on the Skills board, was dropped 2026-12-14); each shows live / stale / empty correctly (tested by simulating failures). From step 8: contact messages saved in the DB (`contact_message`, a DB rate limiter on `contact_attempt`) and listed in the admin, plugged into the contact form's `ContactStore` seam (data model in `design/m8/ARCHITECTURE.md`). Store + DB rate limit built (`lib/db/contact-store.ts`, `lib/db/rate-limiter.ts`; needs `CONTACT_HASH_SALT`); admin list still to do | `database-expert`, `backend-dev` |
| 8 | **Contact** | "Your move." scene, form works with and without JS, Resend email (plain `fetch`, no new dependency), honeypot + timing + rate limit (Vercel WAF rule + in-memory), no cat in Contact (Mero on the window sill was built, then dropped by the owner), the same form in plain words on `/quick`. **Saving messages in the DB and the admin view moved to step 7** (through the `ContactStore` seam in `lib/contact/process.ts`). Architecture: `design/m8/ARCHITECTURE.md` | `frontend-dev` |
| 9 ✅ | **Mero in her places** (done 2026-12-20; replaces "Cat everywhere") | No walking between sections (decided 2026-12-14). Mero already sits where something real holds her: behind the chess table's right end in Projects (curious "?" when a piece is hovered or focused) and peeking over the bookshelf in About. Petting: a real "Pet Mero" button → happy pose, "prrr", "Mero purrs." for screen readers, 1.4 s cool-down. One cat on screen at a time. Tried and dropped: a yarn cat in How I Work and a cat under the Skills board (both looked pasted on); paw trail, pen knock, meow, fume. How I Work and Skills keep the hero cat as before. Contact spot waits for step 8. 404 page unchanged. Spec: `design/m9/SPEC.md` | `frontend-dev` |
| 10 | **Polish + launch** | Lighthouse mobile ≥ 90, LCP < 2.5 s, CLS < 0.1, JS ≤ ~200 KB gz, axe clean, OG images, sitemap, real-phone check, real content swapped in, domain connected | all reviewers |

**Parallel work:** D runs while Abhishek gathers resources. 4, 5, 6 are independent after 2. 7 can start any time after 0 (it's backend only).

## Risks
| Risk | Impact | Mitigation |
|---|---|---|
| Cat / art looks cheap | High: the whole concept rests on it | Design spec first, milestone 1 is a go/no-go prototype; Rive + illustrator as upgrade path |
| JS budget blown by GSAP + Lenis + scenes | Medium | Lazy scenes, keep Supabase/zod/MDX off the client, bundle check in CI |
| Board flip between pages | Medium | Fake it: animate flip to a cream page, then navigate; case study (chess-book page) opens on the same cream page |
| Camera mode breaks keyboard focus / anchors | Medium | Focus scrolls the camera; fixed-height scenes from milestone 2 |
| Scope creep (it's a big build) | High | `/quick` ships in milestone 0; nice-to-haves stay in the backlog until launch |
| Real content late | Medium | Placeholders everywhere, content validated by schema, easy swap |
| Chess.com public API slow, down or changed | Low | No key to manage; server-only fetch with a 3 s timeout, last good value from `live_snapshot` (stale), designed empty copy if there is none |

## Open questions
Answered 2026-12-06: Spotify Premium = yes · music silent by default, visitors search + play via the header popup (music later dropped, 2026-12-14) · cat = **Mero** · Queen = visual regression tool · no deadline.

Still open:
1. Do you want to **own a domain** now? Resend needs a verified domain to send email from your address.
