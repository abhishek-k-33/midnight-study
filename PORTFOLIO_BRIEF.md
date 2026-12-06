# Project Brief: "The Midnight Study" — Portfolio Website (v2)

> **v2 notes.** This is a revised version of the original brief (kept in `PORTFOLIO_BRIEF.v1.md`).
> The core concept is unchanged: one lamp-lit room at night, a cat as the guide, five interests.
> What changed and why is listed in **"Changes from v1"** at the end of this file.

## Who I am
I'm **Abhishek Kushwah**, a **full-stack web developer who is design-first**. Monogram: **AK** (logo pill, favicon, signature). This is my personal portfolio. It must feel like an Awwwards-level, scroll-driven, interactive experience, not a template. It reflects my five interests: **cats, chess, learning languages, reading books, and music**.

GitHub: https://github.com/abhishek-k-33

## Who it is for (and what they need)
1. **Recruiters and hiring managers.** They give a site 30–60 seconds. Within the first screen they must learn *who I am, what I do,* and *how to see my work*. They must never feel trapped inside an experience.
2. **Fellow developers and designers.** They will explore the details, hunt for easter eggs and read the case studies.
3. **Potential clients / collaborators.** They need a clear way to contact me.

**Rule:** the experience is the wrapper, never a wall. Every piece of content must be reachable in one or two clicks without "playing" the site.

---

## The Core Concept
The whole site is **one warm, lamp-lit room at night** (my study). The visitor scrolls and the camera slowly moves through this room. Every object in the room shows a different side of me.

**My cat is the guide.** It walks ahead to whatever comes next, so visitors always know where to look. The cat appears throughout the site and ties everything together. The cat's name is **Mero** — used in copy, alt text, handwritten notes and the 404 page.

### Always-visible UI (outside the room)
- **Header = three floating pills** (inspired by deckerj.com's header, translated to the night room):
  1. **Logo pill** (left): a tiny **cat avatar** + my monogram **AK**. The avatar mirrors the real cat (eyes closed while it sleeps in the hero, awake after). On hover the pill **tilts a few degrees with a springy overshoot**.
  2. **Nav pill** (centre): Work · How I work · About · Skills · Contact. One **highlight pill slides between the links** (left + width animate with a springy overshoot) following the hover, and rests on the **current section** while scrolling.
  3. **Email pill** (right, resting at a slight tilt): my email + an **amber "Copy" button** inside → "Copied ✓" in handwriting for 2 s. Next to it: a small round **music pill** (vinyl icon, opens the music popup, see below) and a **"Quick view"** pill.
- **Pill style:** cream paper fill, 2px warm-ink border, fully rounded, and a **hard offset shadow** (no blur, 4px down) in deep ink so they look like thick paper tokens on the desk. **Pressing** a pill sinks it into its shadow (moves down 4px, shadow shrinks) — tactile.
- **Header motion:** hides when scrolling down, slides back when scrolling up (smooth ease, ~0.7 s); always visible on focus. Nav links smooth-scroll (Lenis) to their section.
- **Same pill system everywhere:** the How I Work stepper (active step = tilted pill), filter chips, tags, the "Offer a draw" button.
- Accessibility: real links/buttons, visible focus = the same highlight pill, `aria-current` on the active section, Copy announces "Email copied" to screen readers; no overshoot under reduced motion.
- Mobile: logo pill + a menu pill that opens a full-screen sheet of large pills; email pill moves into the sheet.
- **Quick view** (`/quick`): a plain, fast, single-column page with the same content — intro, projects, about, skills, contact, résumé download. Made for recruiters in a hurry, screen readers and slow phones. Same content source as the room, so it never goes out of date.
- A **résumé PDF** download link (top bar and contact section).

---

## Sections (in scroll order)

### 1. Hero — The Cat Wakes Up 🐱
- The site opens on the room at night. The cat is **asleep on my keyboard**.
- A **fixed, readable two-tone headline** is visible immediately (no waiting for animation), in cream + muted grey:
  **"I design interfaces,** / *and build everything behind them."* — subline: "Abhishek Kushwah · full-stack developer, design-first." + a **"See my work"** button that jumps to the chessboard. (Final wording in my own voice.)
- **Engraving portrait:** a small framed **stipple/engraving-style portrait of me** hangs on the wall above the desk (dots/lines like an old book illustration, lit by the lamp). First version made from my photo: `concepts/portrait/engraving.png` (line engraving in an oval frame, ink on cream; script-generated). The original photo `references/portrait/photo-original.jpg` must **never be committed** to the public repo (add to `.gitignore`).
- **Handwritten notes with arrows** (in my own handwriting font, see Design Direction): one points at the portrait — "me, before coffee ↙"; one points at the cat — "Mero, the actual boss →".
- **Floating tokens in the lamp light:** faint words drift like dust specks in the light cone, with gentle parallax — a mix of my worlds: `.tsx`, `git push`, `SELECT *`, `200 OK`, `e4 e5`, `Nf3`, `こんにちは`, `नमस्ते`, `p. 214`. Few, faint, never over text.
- A greeting **cycles through "Hello" in my languages**: こんにちは (Japanese) → नमस्ते (Hindi) → Bonjour (French) → Hallo (Dutch) → Hello (English).
- As the user starts scrolling, the cat **wakes up and stretches**, and the camera **pushes in toward the desk**. Then a short two-tone line: **"That's the room.** / *Here's how I work."*
- No long preloader. If something must load, the sleeping cat *is* the loading state.

### 2. Statement — the sentence that fills in ✍️
- One big sentence, centred on the desk's paper, whose words **fill from faint grey to cream as you scroll** (scrubbed, word by word). Key words pop into **lamp-amber pills** with tiny icons: "I **listen** first, **design** what you need, **build** it end to end with [React] [Next.js] [Postgres], and **ship** it to real people." (decided 2026-12-06) Tech names appear as small **paper labels** (cream, slight tilt, soft shadow, like a sticker on paper).
- Under reduced motion: the sentence is simply shown in full.

### 3. Projects — The Chessboard ♟️ (the centrepiece)
*(Work comes right after the intro: it's what visitors came for.)*
- Projects are **pieces on a chessboard**. Each piece type is a kind of project:
  - **Queen** → my flagship full-stack project (candidate: my visual-regression testing tool — CLI, dashboard, GitHub Action, npm package)
  - **Knights** → creative or experimental work ("tricky moves")
  - **Rooks** → solid backend or systems projects
  - **Pawns** → small tools and experiments
- **Hover (desktop) / first tap (mobile)** on a piece: its **legal moves light up** (real movement rules for that piece; other pieces block lines like in real chess) and a small label shows the project name.
- **Click / second tap**: the piece **moves**, then the **board flips** and turns into that project's **case study**.
- Each case study is a **real page with its own URL** (`/work/[slug]`), so it can be shared, indexed and opened directly. The board flip is the transition into it; "Back to the board" returns to the same spot.
- Naming: the **real project name comes first**, the chess opening is a subtitle. Example: **"Pixel Sentinel"** — *The Sicilian Defence*. (Clear first, playful second.)

#### Case studies = pages from a chess book (annotated games)
Each case study looks like a page from a classic **annotated chess games book**: the project is a "game", and the key decisions are its "moves" with annotations. It joins two of my interests (chess + reading) and keeps the bookshelf (About = my *story*) separate from the chess book (Projects = my *games*).

- **Page header:** "Game 3 · Pixel Sentinel" · *The Sicilian Defence* · year · **Result: 1–0 (shipped)** / ½–½ (paused) / 0–1 (archived, with lessons).
- **Summary box first** (for people in a hurry): what it is, my role, stack, result, links (live, repo). Plain words, no chess jargon.
- **The game, move by move:** numbered sections in plain-language headings — problem → my role → design decisions → architecture → results. Each decision is a "move" and may carry an annotation mark as flavour:
  - **!!** brilliant · **!** good · **!?** interesting · **?!** dubious · **?** mistake → each "?" ends with an honest *Lesson*.
- **Diagrams:** screenshots and architecture drawings shown like chess-book board diagrams — framed, captioned ("Diagram 2: the diff dashboard after 12. Fx…"), all in **one consistent print-style image treatment**.
- **Book typography:** two-column print layout on desktop (one column on mobile), serif body, figurine/mono for notation, running header and page number, generous margins, cream paper on the warm night background.
- **Architecture diagrams build themselves:** in each case study the system diagram (frontend → API → database → services) starts as one node and grows its connections as you scroll, node by node with labelled pill tags — in the chess-book diagram style. Shows the full-stack thinking without a wall of text. Static, complete diagram under reduced motion and on `/quick`.
- **Pinned diagram that follows the moves:** like a chess book, where the diagram shows the position after the move. On desktop a sticky side panel (screenshot or architecture diagram) **changes as you scroll through the moves**; on mobile the diagram sits above each move.
- **Handwritten margin notes with arrows** in my handwriting font: honest asides next to the text ("this one hurt →", "would do again ✓").
- **Typeset reveal:** headings and moves appear as if being typeset (letters set one by one with an amber caret). Off under reduced motion.
- **Closing:** "Final position" — each original request/problem shown as a note that now carries its **result number** (e.g. "Visual bugs slipped to prod" → **0 in 3 months**), what I'd play differently next time — then "Next game →" to the next project.
- A **scoresheet** next to the board shows my **Lichess rating and last game** (live data). Below the board, a plain **"All projects" list** for people who don't want to play.

### 4. How I Work — the monitor on the desk 🖥️
*(New. Inspired by deckerj.com's "Many hats" — rebuilt in our room and with my real project, not a fake demo.)*
- The camera settles on the **monitor on my desk**. A **pinned stepper** runs along its stand, plain words first, chess phase second:
  **Listen** (*Preparation*) → **Think** (*Opening*) → **Design & Code** (*Middlegame*) → **Ship** (*Endgame*) → **Measure** (*Analysis*).
- As you scroll, **one real project** (the Queen) evolves on the monitor:
  1. **Listen:** sticky notes with real requests/pains appear around the monitor frame.
  2. **Think:** the ones that don't matter get **crossed out** in amber pencil; the few that matter stay.
  3. **Design & Code:** a **scan line** sweeps the screen and turns a rough wireframe into the real UI (and a code view peeks in).
  4. **Ship:** a deploy moment — terminal line `✓ deployed`, version tag, the cat taps the Enter key.
  5. **Measure:** every remaining sticky note gets an **amber result number**, with dotted threads to the part of the UI that solved it.
- Below the monitor: **4 index cards** with my working principles (tiny drawings on each), and "Works well with" **paper-label pills** (design, product, backend, data…).
- Keyboard: the stepper is also clickable tabs. Reduced motion: each step shown as a static frame. Mobile: steps stack vertically, monitor shrinks to a phone-sized screen.

### 5. About — The Bookshelf 📚
- A **bookshelf** where each **book spine is one chapter of my story**: "Origins", "Education", "Experience", "What I believe about design".
- **Clicking a book** makes it **slide out** and open with a **page-flip animation** showing that chapter.
- The **"Origins"** book opens on a page with my **engraving portrait** (same style as the one on the wall).
- Books are real buttons: keyboard focusable, Enter/Space opens, Escape closes, focus returns to the spine.
- One thin spine is a **manga: *Steel Ball Run, Vol. 1*** (my favourite JoJo part), drawn in our own style — **no official cover art, logo or characters**. Hover/focus shows a small handwritten note in my own words (e.g. "Favourite read. Still thinking about the ending."). A quiet nod for fans.
- One book is the **"Currently Reading"** book — it **glows** and shows live data (title, author, cover from Open Library by ISBN, my progress).

### 6. Skills — Languages I Speak 🌏
- My tech stack is shown **as languages I speak**, with fluency levels:
  - "JavaScript — Native", "React — Fluent (C1)", "Rust — Beginner (A1)"
- Use **CEFR only** (A1 → C2, plus "Native"). *(JLPT dropped: its scale runs the other way — N1 is best — which makes mixed levels confusing.)*
- Skills are a **stack of flashcards** that **flip when clicked**. The **back of each card is the proof**: which projects use it, linking to that chess piece / case study.
- **Connection threads** (inspired by identia.com's self-building graph): hovering or focusing a flashcard draws thin amber threads from it to the chess pieces (projects) that used that skill, with small mono pill labels — like string on a detective's board. On mobile, tapping a card shows the same threads. Under reduced motion the threads appear without drawing.
- A **sticky note** on the desk shows my **language-learning streak** (live data).

### 7. Contact — "Your Move." ✉️
- The **cat walks over to an envelope** on the desk.
- Heading: **"Your move."**
- Main button: **"Offer a draw (let's collaborate)"** → opens a short contact form (name, email, message).
- Also shown plainly: email address (with **Copy** button), GitHub, LinkedIn, résumé download.
- **Very end of the site:** a hand-drawn arrow with **"To be continued ⟵"** in the bottom corner — a JoJo homage for fans. We draw the arrow ourselves; **no song, no official art**. It fades in only once the visitor reaches the true bottom (static under reduced motion).

### Music — the music pill 🎵 (decided 2026-12-06)
- **Silent by default.** Nothing ever plays unless the visitor chooses a song.
- The **music pill** (vinyl icon) in the header opens a **small popup** (a paper card, same pill style; on mobile a bottom sheet):
  - **Search box:** the visitor types a song or artist and gets up to 10 results (Spotify search, run on our server).
  - **Pick a result → it plays** in a compact Spotify player inside the popup, with play/pause.
  - **Before searching:** a short list of **"Abhishek's picks"** (songs I choose) and a line with what **I'm listening to right now** (or "last played").
- **Playback rules (Spotify's, not ours):** visitors logged into Spotify in that browser hear the full song; everyone else hears a **30-second preview**. The popup says this in one small line.
- The player lives in the site's outer layout, so a chosen song **keeps playing** when the popup is closed or the visitor opens a project page. Closing it or pressing pause stops it.
- The **record player on the desk** is decoration that comes alive: it **spins only while a song is playing**, and spins faster when the visitor scrolls faster (visual only).
- Optional small sound effects (page flip, chess piece "clack", paper rustle): a toggle in the same popup, **off by default**.
- If Spotify search is down or over its limit, the popup quietly shows only "Abhishek's picks" (those play without the search service).

---

## Cat Behaviours (site-wide)
- **Paw prints follow the cursor** as a soft, fading trail. Desktop only; off for reduced motion; never more than a few prints on screen.
- If the visitor is **idle for ~20 seconds**, the cat **knocks a pen off the desk**. At most once per visit.
- **Easter egg:** typing **"meow"** makes the cat react — but **ignored while the visitor is typing in a form field**.
- The cat **walks ahead to the next section** as the user scrolls (the guide).
- **Cat art (updated 2026-12-06): use Abhishek's own pose sheet** `references/cat/pose-sheet.png` (9 poses, black cat, amber eyes, small mouth/nose, fur tufts, doodle stars) instead of drawing one in code. Cut-outs with transparent backgrounds are in `concepts/cat-poses/` (preview: `concepts/cat-poses/preview.png`). Small mouths are fine — the "no mouth" idea is replaced by this art.
- **Pose → site moment:** sleeping → hero (asleep on the keyboard) · wave → wakes up / says hello · curious "?" → hovering a chess piece, 404 page · peek → peeking over section edges as the guide, above the footer · pounce → idle pen knock · surprised "!" → the "meow" easter egg · tada (laptop) → How I Work "Ship" step, case-study "Final position" · happy (hearts) → contact form sent, clicking/petting the cat · fume → form errors, or if the cat is clicked too many times.
- **Second sheet (16 poses, `references/cat/pose-sheet-2.png`) is now the main set** — cut-outs in `concepts/cat-poses-2/` (Gemini watermark removed, preview `concepts/cat-poses-2/preview.png`). It adds **walk** (guide between sections), **stretch** (waking up), **sit** (on the desk / by the envelope), **sit-happy** (eyes closed → blink / slow-blink frame for "sit"), **yarn** (playful idle / "How I Work" break), and a "Hello!" wave for the hero.
- **Known limits:** one walk frame only → the guide walks with a springy bob-and-glide (sticker style), not a full walk cycle; a real 4–6 frame cycle can be added later. Poses are ~450px → sharp up to ~225px on retina; ask Gemini for single poses at higher resolution (or upscale) for the large hero cat.
- **Animation approach:** pose swaps with a springy squash/bounce between them, plus small GSAP motions (breathing bob, tilt, tail sway on separate layers where we cut them out). On the night background: amber rim glow via drop-shadow; amber doodles stay amber.
- *(Earlier direction, kept for reference)* **Cat look (decided 2026-12-06, style reference `references/cat/style-reference.png`):** a **2D black cat** in a cute, hand-drawn style — charcoal fill with a thick, slightly wobbly near-black outline, pointy ears with little fur tufts, a fluffy chest tuft drawn with jagged strokes, a fluffy-tipped tail, soft hatched blush marks. **Big round amber eyes with vertical slit pupils** (lower half of each eye a deeper amber). **No mouth, no nose** — only eyes and the cat silhouette. Small hand-drawn amber **doodle stars/sparkles** appear around it for happy moments. The reference image is someone else's art: we **design our own cat in this style**, we never trace or copy it.
- **Black cat at night — staying visible:** a black cat on midnight navy could disappear, so: (1) the fill is a warm charcoal a few steps lighter than the background; (2) the lamp gives it a **warm amber rim light** on the side facing the lamp; (3) **the eyes glow softly** — in darker parts of the room you mostly see two amber eyes, which makes the cat a natural guide. The eye amber = the site's lamp-amber accent.
- **Expressions without a mouth:** pupils (thin slits = calm, wide round = excited/curious), eyelids (half-closed = sleepy, **slow blink** = friendly), ears (forward, flat, twitch), tail (flick, curl, puffed), and doodle sparkles. The "meow" easter egg shows a small handwritten **"mrrp!"** next to it instead of an open mouth.
- **Hand-drawn feel in motion:** an optional subtle **"boiling line"** effect (the outline switches between 2–3 slightly different drawings ~10 times a second, like hand-drawn animation) when the cat is idle. Off under reduced motion.
- **Cat states to build:** asleep · waking/stretch · idle (tail flick, blink) · walking · sitting · pen knock · "meow" reaction · looking at the cursor.
- **404 page:** "Mero knocked this page off the desk." + link home.

---

## The "Full Stack" Part — Live Data
The room shows **real live data** to prove backend skills, not just animations.

| Object in room | Live data | Source | Refresh |
|---|---|---|---|
| Scoresheet by chessboard | Lichess rating (pick: rapid or blitz) + last game (opponent, result, opening) | Lichess public API (no key needed) | cache ~10 min |
| Music popup | My Now Playing / Last played | Spotify Web API (my refresh token, server-side; I have Premium) | cache ~30–60 s |
| Music popup | Song search for visitors (max 10 results) | Spotify Web API search via our server, rate-limited per visitor | cache each search ~1 day |
| Glowing book | Currently Reading | My database + Open Library cover | on admin save |
| Sticky note | Language streak | My database: store the **streak start date**, compute the days | daily |

**Rules**
- All keys/secrets stay **server-side** in environment variables. Never sent to the browser.
- Every live widget has three states, all designed: **loading**, **live**, and **fallback** (show the last good value saved in the DB, e.g. "Last played: …", never an empty box or an error).
- Spotify note: since 2026, Spotify developer apps in "development mode" need the owner to have Premium (I do), share one request quota per account, and search returns at most 10 results. Check the current rules at build time. Fallback: "Abhishek's picks" only.
- Streak note: storing the start date means the number updates itself every day. I only touch it in admin if the streak breaks.

### Content vs. data (what lives where)
- **Long-form content lives in the repo as MDX** (case studies, About chapters, skills list). It is versioned, supports images, and works with the static Quick view and SEO.
- **Small, often-changing data lives in the database** (currently reading, streak start date, last-known Spotify/Lichess values, contact messages).
- **Admin panel** (`/admin`, only me): edit currently reading book + progress, streak start date, and read contact messages. Login with **GitHub OAuth, allowed only for my GitHub account**.

---

## Design Direction
- **Colours:**
  - Midnight navy (background / night)
  - Warm lamp amber (light, highlights, accents)
  - Cream paper (books, pages, cards)
  - A **subtle checkerboard pattern** as a recurring motif
  - Every text/background pair must pass WCAG AA contrast (careful with amber on navy and cream text on navy at small sizes).
- **Fonts:** (final choice made in the design spec)
  - An elegant **serif** for the "book" feeling — candidates **Fraunces** (variable, warm) or **Instrument Serif** (display only; would need a body partner)
  - A **monospace** for **chess notation and code**
  - Self-hosted via `next/font`, subset, `font-display: swap`.
- **Visual style:** a **2.5D illustrated room** — flat layered illustrations with depth/parallax — **not full 3D**. Fast, **hand-crafted**, cozy, warm, quiet, a little playful.
- **Illustration plan (important):** the art is the biggest risk. Choose a **flat, geometric style that can be built as SVG in code** (shapes, simple gradients, light grain texture). That way placeholders already look like the final style, and the cat can be animated part by part. Real illustrations can replace pieces later without code changes.
- **Layout system (text areas):** inspired by identia.com — consistent outer margins, asymmetric two-column blocks (headline left, body + action right), hairline dividers, full-width list rows (icon · title · one line · arrow), thin vertical rules between numbers, nothing centred by default. Used for section intros, `/quick`, case-study summary boxes and the "All projects" list. Section titles are **two-tone**: statement + muted follow-up ("**Projects.** *Every piece has a story.*").
- **Motion signature (two easings, used everywhere):** a **springy overshoot** for small UI things (pills, highlight, tilts, stickers) ≈ `cubic-bezier(0.3, 1.5, 0.5, 1)` over ~0.5 s; a **soft settle** for big moves (header, panels, camera) ≈ `cubic-bezier(0.2, 0.8, 0.2, 1)` over ~0.7 s. Press = 4px sink. Fine-tune in the design spec.
- **Handwriting font:** used for notes, arrows and asides across the site. Best option: **my own handwriting turned into a font** (one sheet scanned → font with a tool like Calligraphr). Fallback: a free handwriting Google font.
- **Paper labels instead of loud stickers:** cream paper pills/labels with a slight tilt, soft shadow, sometimes a bit of tape — the cozy version of deckerj.com's stickers.
- **Borrow techniques, not looks:** deckerj.com is a big influence, but nothing is copied — no copied wording, layout, colours or portrait style. Everything is translated into the night-room world. A portfolio that resembles a known designer's site gets noticed in the design community, and not in a good way.
- **The lamp light is the lighting system:** a soft radial amber glow from the desk lamp that falls off into navy. Objects near the lamp are warmer and brighter.

---

## Tech Stack
- **Next.js** (App Router) + TypeScript, deployed on **Vercel** (preview deploy for every PR).
- **GSAP + ScrollTrigger** for scroll-driven animation (camera, cat, transitions). GSAP's **Flip** plugin for the board flip and book slide-out.
- **Lenis** for smooth scrolling (turned off for reduced motion).
- **No Framer Motion** — one animation system (GSAP) is enough and keeps the bundle smaller. Small hover states use plain CSS.
- **Cat:** layered **SVG rig animated with GSAP** (head, body, tail, legs as separate parts). Upgrade path: **Rive** state machine if a real illustrator makes the cat later.
- **Database + auth:** **Supabase** (Postgres + GitHub login) — one service for both. Only a few small tables.
- **Content:** MDX files in the repo.
- **Contact email:** server action + **Resend**, with a honeypot field and rate limiting against spam. Messages also saved to the DB.
- **Analytics:** privacy-friendly (Vercel Analytics or Plausible), no cookie banner needed.

---

## Quality Requirements
- **Build content-first.** The server-rendered HTML contains all the real content as plain, semantic markup. The room and animations are layered on top. If JavaScript fails, the visitor still gets a working, readable page.
- **Performance budget** (mobile, checked with Lighthouse):
  - Performance ≥ 90, LCP < 2.5 s, CLS < 0.1
  - Initial JavaScript ≤ ~200 KB gzipped
  - Each section's illustrations and code load lazily, when that section gets close
  - Audio loads only after the visitor clicks play
- **Responsive (375 / 768 / 1440 px):**
  - Desktop: full camera movement through the room.
  - Mobile: the room becomes a **vertical walk** — objects stacked top to bottom, the cat walks down between them. Light parallax only.
  - Chessboard on mobile: tap = show moves + name, second tap or "Open case study" button = open.
- **Accessibility:**
  - `prefers-reduced-motion`: no camera movement, no Lenis, no cursor trail; content fades in instead.
  - Keyboard: books, flashcards and chess pieces all reachable by Tab; the chessboard supports **arrow keys** between squares, Enter to select.
  - Screen readers: each piece announces e.g. "Queen: Pixel Sentinel, flagship full-stack project". Decorative layers are hidden from screen readers.
  - Visible focus styles that fit the design (amber outline glow).
  - Alt text for meaningful images; WCAG AA contrast.
- **Audio:** never autoplay; clear mute control always visible; remember the choice for the visit.
- **SEO:** site title "Abhishek Kushwah — Full-stack developer, design-first", meta tags, Open Graph image of the room (one per case study too), sitemap, `robots.txt`, structured data (Person).
- **Testing:** Playwright screenshots at 1440 / 768 / 375 after every milestone; automated accessibility check (axe); live-data fallbacks tested by simulating API failures.

---

## Build Order (milestones)
Each milestone is its own branch + pull request, with a preview deploy and a visual review before merge.

0. **Foundation:** Next.js + TypeScript setup, Vercel deploy, design tokens (colours, fonts, spacing), MDX content model, and the **Quick view page with all placeholder content**. *(This gives a working, shippable portfolio from day one.)*
1. **Room shell:** layered SVG room, top bar, Lenis + GSAP scroll "camera", reduced-motion mode, mobile vertical layout.
2. **Cat rig + Hero:** SVG cat with its basic states; sleep → wake on scroll; multilingual hello; intro line + "See my work".
3. **Chessboard + case studies:** board, pieces, legal-move highlights, keyboard support, move + flip transition, `/work/[slug]` pages, "All projects" list.
4. **Bookshelf:** spines, slide-out, page-flip, Currently Reading book (placeholder data).
5. **Skills flashcards:** CEFR levels, flip, "proof" backs linking to projects; sticky note (placeholder).
6. **Music popup:** header music pill, search popup, Spotify player, my picks + now playing, desk record player spins while playing, optional sound effects.
7. **Contact:** "Your move.", form, Resend email, spam protection, résumé download.
8. **Backend & live data:** Supabase tables, admin panel with GitHub login, Lichess, Spotify (now playing + search), streak, currently reading — all with loading/fallback states.
9. **Cat everywhere:** guide walking between sections, paw-print trail, idle pen knock, "meow" easter egg, 404 page.
10. **Polish:** performance budget, accessibility audit, SEO + OG images, cross-browser and real-phone checks.

Use **placeholder illustrations and content** where real ones aren't ready, and keep them easy to swap. Ask me before any major change to this concept.

---

## What I need to provide
- [ ] Cat's name (and a photo of my real cat, if I have one, for reference)
- [ ] Project list, which one is the Queen, and short case-study notes for each
- [ ] Text for the four About chapters
- [ ] Skills list with my honest CEFR levels
- [x] My languages: Japanese, Hindi, French, Dutch, English (hello cycle) — streak language still to pick
- [ ] Lichess username + which rating to show
- [ ] Spotify developer app (I have Premium) for now playing + search
- [ ] Contact email, LinkedIn URL, résumé PDF
- [ ] Domain name (or use the free Vercel URL at first)

## Nice-to-have (after launch)
- **Lamp switch** on the desk as a light/dark toggle (lamp off = darker, moodier room).
- Replay my **last Lichess game** move by move on a mini board in the scoresheet.
- A **visitor's book** (guestbook) on the shelf, moderated in admin.
- More cat moments (chasing the cursor dot, sleeping in the record crate).

---

## Changes from v1
| # | Change | Why |
|---|---|---|
| 1 | Added "Who it is for", a fixed intro line + "See my work" button in the hero | Cycling "Hello" alone doesn't tell a recruiter who I am or what I do |
| 2 | Added a top bar, **Quick view** page and résumé download | Experience sites lose recruiters who can't find the content fast |
| 3 | Moved Projects to section 2 (before About) | Work is what most visitors came for |
| 4 | Music is now a persistent player, not a separate section | The brief already said it's "present across the site"; a section for it added scroll length with little content |
| 5 | Case studies get real URLs (`/work/[slug]`) | Shareable, indexable, back button works |
| 6 | Real project name first, chess opening as subtitle | Clarity first, wordplay second |
| 7 | CEFR only (no JLPT) and flashcard backs show proof (projects) | JLPT runs in the reverse direction; self-rated levels mean more with evidence |
| 8 | Streak stored as a start date | It updates itself; a manual counter goes stale |
| 9 | Long content in MDX; DB only for small live data | Much smaller admin panel; content stays versioned and SEO-friendly |
| 10 | Every live widget has loading / live / fallback states; Last.fm as Spotify fallback | APIs go down; Spotify access is harder to get than it used to be |
| 11 | Dropped Framer Motion; cat as SVG rig on GSAP; Supabase picked; Resend for contact | One animation system, fewer services, concrete choices |
| 12 | Explicit illustration plan (code-built SVG style) | The art is the biggest risk; this makes placeholders look final |
| 13 | Performance budget, mobile "vertical walk" layout, keyboard chessboard, testing plan | The original quality goals had no measurable targets |
| 14 | Build order now starts with a working Quick view and deploy | There's always a shippable site, even halfway through |
| 15 | Small guards: "meow" ignored in form fields, pen knock once per visit, audio speed never changes, music licensing | Avoid annoying or broken edge cases |
| 16 | Added "What I need to provide" and "Nice-to-have" lists | Makes blockers and later ideas visible |
| 17 | Case studies are **pages from an annotated chess book** (moves, !/? marks, diagrams, typeset reveal) — approved 2026-12-06 | Joins chess + reading; honest "?" lessons stand out; inspired by thefold.news's print commitment (see `references/NOTES.md`) |
| 18 | Two JoJo (Steel Ball Run) homages: an SBR manga spine on the shelf + "To be continued ⟵" arrow at the very end — approved 2026-12-06 | A sixth interest as hidden fan details, without breaking the cozy mood; our own drawings only (copyright) |
| 19 | identia.com borrows: skill → project connection threads, self-building architecture diagrams in case studies, a clean asymmetric layout system for text areas, two-tone section titles — chosen 2026-12-06 | Abhishek's picks from that reference: the connection map and the layout |
| 20 | deckerj.com techniques folded in (Abhishek: "incorporate as much as possible") — two-tone hero headline, engraving portrait, handwritten notes, floating tokens, scroll-filled statement section, new "How I Work" monitor section with real project, pinned case-study diagrams, margin notes, result numbers, copy-email — 2026-12-06 | Closest reference to my profile (designer who ships code); translated into the room so it's mine, not a copy |
| 21 | deckerj.com-style header: three floating pills (cat-avatar logo, nav with sliding highlight, email + Copy), hard-shadow paper pills that sink when pressed, hide-on-scroll header, two-easing motion signature — 2026-12-06 | Abhishek asked for the pill header buttons and their transitions |
| 23 | Music reworked: silent by default; header **music pill opens a search popup**, visitors pick and play songs (Spotify player; full song if logged in, else 30-s preview); my picks + now playing; desk record player spins only while playing — 2026-12-06 | Abhishek's call: visitors choose their own music instead of a fixed lo-fi track |
| 22 | Cat look decided: 2D black cat, hand-drawn style, amber slit eyes, no mouth/nose, amber rim light + glowing eyes for night visibility — 2026-12-06 | Abhishek's style reference; eyes double as the site's amber accent |
