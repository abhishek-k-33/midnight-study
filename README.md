# The Midnight Study

The portfolio of **Abhishek Kushwah**, a design-first full-stack developer.

You scroll through a lamp-lit study at night. Mero, a black cat, is your guide. Projects are pieces on a chessboard, each case study reads like a page from an annotated chess book, the About section is a bookshelf, and skills are flashcards.

> **Status:** in progress. Milestones 1–5 and 7–9 are done: the hero room with Mero waking on scroll, the whole page as one camera world, the chessboard of projects that flips into annotated chess-book case studies at `/work/[slug]`, How I work, a five-step stepper that plays the Queen project (Visual CI) on the desk monitor, the About bookshelf, where each chapter is a book that flies off the shelf and opens (with the engraving portrait in Origins and a glowing Currently reading book), and the skills cork board: 20 skills as CEFR flashcards in four shingled decks (like an index-card file, so every skill name shows); a card turns over to show the projects that prove it, with threads to their chess-piece tokens. Mero now sits in her places: behind the chess table in Projects (she turns curious when you hover a piece) and peeking over the bookshelf in About; click or tap her to pet her. Contact works: "Your move." opens a letter-paper form in place (with or without JavaScript) that emails me through Resend; the same form in plain words is on the plain home page. Live data: the scoresheet shows the Chess.com Rapid rating and games count, and the Currently reading book can come from the database on `/` and `/study` (both fall back gracefully when Chess.com or the database is unavailable; the fallback book is content/reading.ts). A private admin page at `/admin` (GitHub sign-in, owner only) lists saved Contact messages, updates the Currently reading book and refreshes the chess numbers; it stays off until a Supabase project is connected. Next: step 10, polish. (The language-streak sticky note was dropped on 2026-12-14.)

### Content status

| Part | Status |
|---|---|
| Projects | Real: **Visual CI** (Queen, d1), **BoardScan** (Knight, f3), **Ankur (CNAMS)** (Rook, a1) with full case studies; **miniblogs** (Bishop, c4) as "Coming soon". Facts are real; the story wording is a draft for Abhishek to check ("Draft wording" tag). |
| Skills | Real list from the résumé, in four groups. Levels are suggestions, marked "to confirm". |
| About | Education is real. "What I've built" is real facts in drafted wording. Origins and On design are placeholders (they need Abhishek's own words). |
| Contact | Email, GitHub, LinkedIn, LeetCode and the public résumé PDF are real. The form needs a Resend API key on Vercel to send (see `.env.example`). |
| How I work | The Visual CI facts are real; the crossed-out ideas and the principles are drafted. |

## Tech

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript (strict) |
| Styling | Tailwind CSS v4, design tokens as CSS variables |
| Motion | Lenis (smooth scroll, desktop only) + one scroll script writing CSS variables; three modes: camera, stack, reduced motion |
| Content | MDX + TypeScript files in `content/`, validated with zod at build time |
| Project board | `lib/chess`: a small, dependency-free chess-move engine |
| Tests and CI | Vitest, ESLint, `tsc`, GitHub Actions |
| Planned | Supabase, Resend, Vercel |

## Run it locally

Needs Node 22+ and pnpm (the version is pinned in `package.json`).

```bash
pnpm install
pnpm dev          # http://localhost:3000   (/ = plain, fast page; /study = the Midnight Study room)
```

Routes: `/` is the plain, fast home page everyone lands on, in everyday language: projects, how I work, skills, about and contact, plus a door to the Study (DESIGN.md §5.13, design/plain/SPEC.md). The Midnight Study room lives at `/study`. Old links still work: `/quick` answers with a permanent redirect (308) to `/`, and `/work` goes to the projects on `/`.

Cookie: visiting `/study` sets one preference cookie, `ms_view=study` (180 days, no tracking), so `/` opens the Study next time; "Simple view" clears it.

| Script | What it does |
|---|---|
| `pnpm dev` | Dev server with hot reload |
| `pnpm build` / `pnpm start` | Production build / serve it |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm test` | Vitest: chess rules, content validation, camera / stepper / bookshelf / flashcard maths |
| `pnpm format` | Prettier |

CI runs lint, typecheck, test and build on every pull request and on pushes to `main`.

## Project structure

```
app/                 routes: / (plain home), /study (the room), /work/[slug] (case studies), not-found, fonts, styles + tokens
proxy.ts             real 404 for unknown case studies, canonical redirects, /quick → /
components/          room/ (code-drawn SVG room, scenes incl. bookshelf + flashcards, camera motion),
                     motion/ (mode provider),
                     chrome/ (header, skip link, hash links),
                     cat/ (Mero), chess/ (interactive board, flip, diagrams), book/ (case-study page),
                     content/ (text pieces, project list, scoresheet)
lib/chess/           board model, legal moves with blocking, board validation (+ tests)
lib/content/         MDX + frontmatter loader, zod schemas, derived data (+ tests)
lib/room/            camera world maths, How I work step maths, bookshelf maths (spines, keys,
                     book history, the book's flight), cork board maths (decks, card labels,
                     thread paths), hand-drawn line wobble (+ tests)
lib/motion/          motion modes
assets/              Mero poses (rim light baked in) and the portrait engraving, optimised by next/image
content/             projects/*.mdx, about/*.mdx (one book each), reading.ts (Currently reading,
                     placeholder until live data), how-i-work.ts, skills.ts (flashcards; proof
                     comes from each project's stack), site.ts
design/              design boards and mockups (HTML + PNG)
concepts/            concept art: cat poses, engraved portrait
tools/               scripts for the portrait engraving and baking Mero's rim light
```

## Content rules

Every project is a chess piece. Its frontmatter sets the piece, the square, the game number and the result (`1-0`, `½-½`, `0-1`). The build fails, listing every problem with its file, if:

- a field is missing or has the wrong type, or a link is not `http(s)`
- two projects share a square or a game number
- there is not exactly one Queen (the flagship project)
- a piece is boxed in and has no legal move
- a case study's MDX breaks the rules (unknown component, wrong nesting, a move that isn't legal, missing Lesson after a `?` move, no Final position); the error names the file and line

## Docs

- [PORTFOLIO_BRIEF.md](PORTFOLIO_BRIEF.md): what the site is, section by section
- [DESIGN.md](DESIGN.md): the design spec (palette, type, components, motion, accessibility)
- [PLAN.md](PLAN.md): architecture and milestones

## Milestones

| | Milestone | Status |
|---|---|---|
| D | Design spec | done |
| 0 | Foundation: tokens, fonts, content pipeline, chess module, `/quick`, CI | done ([#1](https://github.com/abhishek-k-33/midnight-study/pull/1)) |
| 1 | Prototype: room, lamp, cat wakes, header (go / no-go) | done (go given) |
| 2 | Room shell + statement | done |
| 3 | Chessboard + case studies | done |
| 3b | How I work (desk monitor stepper) | done |
| 4 | Bookshelf (About) | done |
| 5 | Skills flashcards (cork board) | done |
| 6 | Music popup | dropped |
| 7 | Live data + saved contact messages / admin | done (needs Supabase to switch on) |
| 8 | Contact (form with and without JS, Resend email) | done |
| 9 | Mero in her places | done |
| 10 | Launch | planned |

## License

The source code is under the [MIT License](LICENSE).

The MIT License does **not** cover:

- **My personal content:** the writing, the résumé, the portrait and the artwork (Mero, the room and the other illustrations, including the ones drawn in code). © 2026 Abhishek Kushwah, all rights reserved. Please don't reuse it.
- **The fonts:** they keep their own licenses (SIL Open Font License 1.1, see [assets/fonts](assets/fonts)).
- **The icons** in `components/icons.tsx`: they come from [Lucide](https://lucide.dev) and keep its ISC License.
