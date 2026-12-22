# Plain home + Midnight Study at /study: plan (approved 2026-12-21)

## Goal
"/" is a plain, fast, good-looking portfolio for everyone (design: SPEC.md and the mockups
here). The Midnight Study (today's room) moves to "/study". No chess jargon anywhere. Phones
get a light page.

## Owner decisions (final)
- Default page: the plain page for everyone. The Study is at its own address, `/study`.
- Remember the choice: cookie `ms_view=study`, set on ANY visit to `/study` (also a shared
  link), cleared by the "Simple view" switch. `proxy.ts` sends a returning visitor from "/"
  to "/study" (307) only on a real browser page load (GET, `sec-fetch-mode: navigate`, no
  `rsc` / prefetch headers, no query string). Crawlers (no cookie) always get "/".
- Switch name: **"Simple view" | "● Midnight Study"** ("Simple | Study" on phones).
- Chess words: plain words everywhere (Shipped / In progress / Step 1 / Results / What I
  learned / Next project / Back to projects); no piece names, squares, openings, game numbers,
  annotation marks or results like "1–0" in visible text or aria labels. The board and pieces
  stay as pictures in the Study. Keep the data fields (piece/square/gameNo/result) internally.
- The Study's floating chess tokens ("Nf3", "e4 e5"): swap for code bits (e.g. `git push`,
  `200 OK`).
- The Chess.com rating card stays in the Study, with a plain heading ("My chess, live").
- Plain style: night colours, same fonts, small Mero (one per view).
- Main line: "I listen first, design what you need, build it end to end … and ship it";
  "Your site, my style, and code that goes the extra mile." as a handwritten note beside the
  buttons (hidden on phones).
- Education on the first screen: "B.Tech CSE · VIT · 2024–2028" (never the campus city).
- Skills on "/": one list, Expert → Learning. The Study keeps its groups.
- The door preview: one small still picture + tiny CSS motion (off for reduced motion). No video.
- `/quick` → 308 to "/". `/work` → "/#work". Old `/#work`, `/#about`, … shares land on the
  matching section of "/".

## Milestones (one branch + PR each)
0. Design: SPEC.md + mockups. DONE, approved.
1. Move the room to `/study` (header links, permalinks, sitemap, canonical, OG image); "/"
   temporarily shows today's /quick content; `/quick` 308 → "/". QA suite base URLs move.
2. Build the new "/" from SPEC.md (door + preview, uneven project cards, Simple view switch).
   Lighthouse mobile ≥ 95. No-JS contact POST works.
3. Remember the choice (proxy + cookie + "Back to projects" logic).
4. Chess wording in code: titleblock (+ the flip veil, must match), result chips, board labels,
   OG images, aria labels, tests, DESIGN.md.
5. Chess wording in content: MDX captions, how-i-work phases, hero tokens → code bits.
6. Lighter Study on phones: pre-rendered images in stack mode, grain off, split RoomMotion by
   mode, solid header pill on phones.

Architecture notes: see the architect's design (summarised above); key files: proxy.ts,
app/page.tsx, app/quick/page.tsx, app/sitemap.ts, lib/seo.ts, components/chrome/Header.tsx,
components/book/BackToBoard.tsx, components/chess/flip.ts, lib/content/{schemas,derive,casestudy}.ts,
components/book/BookMdx.tsx, app/work/[slug]/page.tsx, lib/og/images.tsx, app/styles/room.css.
