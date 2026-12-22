# New "/": the plain portfolio (design spec, v2)

Status: **v2, 2026-12-22.** The owner's five requested changes, plus the current content from `content/` on main. Final owner decisions live in `PLAN.md` (this folder). Where this file says nothing, `DESIGN.md` applies (tokens, fonts, focus ring, pills, Mero rules).

> **v2 was rendered on 2026-12-22** at 1440 / 768 / 375 and corrected: picture heights, the big number on BoardScan's plate, plates that fill the row.

Files in this folder:

| File | What it is |
|---|---|
| `SPEC.md` | This spec |
| `PLAN.md` | Owner decisions and milestones (not mine; unchanged) |
| `index.html` | Mockup v2 of the whole "/" page (one responsive file). It loads the real Visual CI picture from `../../public/work/visual-ci/what-changed.webp` |
| `switch.html`, `switch.png` | The "Simple view ⇄ Midnight Study" switch in both headers (unchanged in v2, still valid) |
| `assets/room-preview.jpg` | Mockup stand-in for the door picture (crop of the Study hero) |
| `assets/miniblogs.webp` | Real screenshot of the live miniblogs sign-in page, 1440×810 |
| `assets/peek.png` | Copy of `assets/mero/peek.png` for the mockup |

---

## 0. Changes in v2 (what moved)

1. **Projects have pictures.**
   - Visual CI shows its real "What changed" screenshot in a paper browser frame, with a one-line caption.
   - miniblogs has a real screenshot of its live sign-in page in the same frame (`assets/miniblogs.webp`, taken 2026-12-22; the build copies it to `public/work/miniblogs/`).
   - Ankur and BoardScan have **no fake screenshots**. Each gets a deliberate typographic "plate" built only from real facts:
     - Ankur: its four languages, each written in its own script.
     - BoardScan: "89 of 100 squares", "829 KB", "runs on a laptop".
   - The uneven grid stays: 7/5, then 5/7. The two pictures sit on a diagonal, and so do the two plates.
2. **The sections are no longer five identical navy panels.** Each now has its own surface:
   - Projects sit directly on the page.
   - How I work is one **cream paper sheet** with a red margin line.
   - Skills is a short navy panel.
   - About is an **open book** (two cream pages, a spine line, a ribbon, Newsreader body text).
   - Contact stays a navy panel with the letter.

   Section padding is smaller (`--section-y` 56→96px, was 72→136px), the gaps between blocks are 16–24px, and section titles are one size smaller.
3. **Less yellow on the first screen.** Amber fill is now used only for the Résumé button and the door's arrow (plus "Midnight Study" in the door title).
   - Copy email is a quiet outline button.
   - The handwritten note is mist, not amber.
   - The contact icons are mist.
   - The lamp glow behind the hero is weaker (opacity .42 → .30).
4. **The door is fixed and refined.**
   - The title no longer overlaps the light. It sits below the floor light, exactly as wide as the frame, so its left edge lines up with the frame and its arrow lines up with the frame's right edge.
   - The floor light is a soft radial glow with no hard edges (no more `clip-path`).
   - New hover / focus / press states use only transform and opacity, with a reduced-motion version (§6).
5. **Skills fit in a few lines.** One wrapping flow of chips, strongest first, with the level name and five dots at the start of each group. There are no rows, so there is no near-empty "Expert" row. Expert and Advanced chips are cream, so they read first. About 380px tall at 1440.

Also new in v2:
- Content is current: Origins and On design are real text, Education no longer names the campus city, miniblogs is 2026, and Ankur is "In progress".
- All "to confirm" and placeholder notes are removed.
- The hero label is "B.Tech CSE · VIT · 2024–2028".

---

## 1. Direction (unchanged)

**The hallway outside the Midnight Study.** "/" is the calm, night-blue hallway. Everything a recruiter needs is on the wall in clear type, and on paper you would find on a desk. At the end of the hallway a door stands open, warm lamp light on the floor, with the room and Mero asleep inside. The door leads to `/study`.

In v2 the hallway has more "things" in it. Each section is a different object on the night page:

| Section | Object |
|---|---|
| Projects | Paper cards |
| How I work | A sheet of paper |
| Skills | A dark tray of labels |
| About | An open book |
| Contact | A letter |

It is still one site: the same three colours (night, cream, ink), the same fonts, the same hard ink shadows. No chess words anywhere. The only uses of "chess" are in BoardScan's own description, because that is what the app is for.

---

## 2. Routes and the switch

Routes are as in `PLAN.md`:
- "/" is this page.
- `/study` is the room.
- `/quick` gives a 308 redirect to "/".
- `/work` sends to "/#work".
- The `ms_view` cookie behaviour is described in PLAN.

Section ids on "/": `work`, `how-i-work`, `skills`, `about`, `contact`.

**The switch** is unchanged from v1 (see `switch.html` / `switch.png`): two links styled as one segmented pill, `<nav aria-label="Site version">`, `aria-current="page"` on the current one.
- Labels: "Simple view" · "● Midnight Study", or "Simple" · "Study" on phones.
- 44px segments.
- Ink fill marks the current page.
- The amber lamp dot always marks the Study.
- Page-to-page transitions belong to `design/transitions/SPEC.md` (another designer); this spec does not define them.

---

## 3. Layout per breakpoint

Grid and spacing follow DESIGN.md §4: 12 columns, 24px gutter, `--margin` 20→36px, max page 1368px.

### 3.1 First screen (fits above the fold at 1440×900 and 375×812)

Desktop 1440:
- Text: columns 1–7, the door: columns 8–12.
- The door is 420px wide and centred in its columns. Its label, frame, sill, floor light and caption all share that 420px width (the sill sticks out 14px on each side, like a real sill).
- Order of the text column:
  1. Label "B.Tech CSE · VIT · 2024–2028"
  2. h1 "Abhishek Kushwah" with the italic second line "full-stack developer, design-first."
  3. The statement
  4. Buttons: **Résumé (amber)**, See my work (cream), and the handwritten note in mist
  5. A hairline, then the contact row: email + quiet Copy, LinkedIn, GitHub
- Estimated bottom of the door caption: about y 830. Check this in the render: if it passes 880, shrink `--door-w` to 400px.

Tablet 768: one column. The door becomes a wide card (150px picture on the left, caption on the right, arrow at the right). This is unchanged from v1 apart from the alignment fixes.

Phone 375, about 675px in total:

| Block | Height |
|---|---|
| Pill | 52 + 12 |
| Label + name + role | ~190 |
| Statement | ~75 |
| Buttons | 48 |
| Contact row: Email · LinkedIn · GitHub (Copy hidden here; it is in Contact) | 44 |
| Door card: 96px thumb | ~160 |

On phones the handwritten note is hidden, and the header's running board is still (in the mockup it is hidden on phones, which keeps the mockup simple; the build may show it still).

### 3.2 After the first screen: one stack, five surfaces

All five blocks sit in one vertical stack with a gap of `--stack-gap` (16→24px).

| # | id | Surface | Header style | Height at 1440 (estimate) |
|---|---|---|---|---|
| 01 | `work` | **Page background** (no panel) | Kicker + two-tone title left, intro right | ~2,000px (pictures) |
| 02 | `how-i-work` | **Cream sheet** inside the page margins, radius 6, red margin line, cast shadow `8px 10px 0 rgb(7 11 22/.45)` | Same pattern in ink: kicker amber-800, title ink-900, italic ink-500 | ~640px |
| 03 | `skills` | **Navy panel** (night-800, inset 8px, radius 20), short padding 40→64px | Title in a 3-column side bar, flow in the other 9 | ~380px |
| 04 | `about` | **Open book** inside the page margins | Small title above the book ("About me." / *The short book.*) | ~820px |
| 05 | `contact` | **Navy panel** | As v1 | ~760px |

The rhythm runs page → paper → navy → paper → navy, so no two neighbouring blocks share a surface.

**01 Projects**
- Desktop grid: row 1 is Visual CI (7 columns, picture) and Ankur (5, plate). Row 2 is BoardScan (5, plate) and miniblogs (7, picture).
- Tablet and phone: one column.
- Below the grid: "Prefer pictures? See these projects in the Midnight Study →".

**02 How I work** (on the sheet)
- Desktop: five steps in a row on a dashed ink line.
  - Step 1 has an amber dot and the sticky notes, with the dropped idea struck through; screen readers hear "Dropped: …".
  - Step 5 lists the results.
- Below the steps: a dashed rule, the handwritten heading "Four rules I keep on my desk:", and the four rules as a plain 4-column list. No tilted cards, which is calmer on paper.
- Tablet: 2 columns.
- Phone: a vertical timeline, and the rules in one column.

**03 Skills**: see §4.7.

**04 About** (the open book)
- Desktop: two pages, side by side.
  - Left page: Chapter 1 Origins and Chapter 2 On design, in full, with Newsreader body text and a Fraunces drop cap on each first paragraph.
  - Right page: Chapter 3 Education (two entries), Chapter 4 What I've built (four one-line rows: name, plus one plain line), and the **"Reading now" slip** tucked in at a −1.2° tilt.
  - Running heads in mono at the top of each page, page numbers 1 and 2 at the bottom, and an oxblood ribbon hanging from the top edge.
- Phone: the pages stack. The spine line goes, and a dashed line separates the two pages.

**05 Contact**: as v1. The contact list sits on the left. The letter card with the form is on the right, with Mero peeking over its top edge. The Copy button is the quiet style.

**Footer**: as v1.

---

## 4. Components (with states)

### 4.1 Pills
As DESIGN.md §5.0. Hover lifts 1px with a 5px shadow, press sinks 4px with no shadow, and focus keeps the shadow and adds the two rings.

On the first screen only **Résumé** is amber. "See my work" is cream.

### 4.2 Quiet Copy button (new in v2)
Used in the hero and in Contact.

| State | Look |
|---|---|
| Default | 32px tall, padding 0 12px, radius 999, 1px night-600 border, transparent fill, mist-300 text, 600 13px |
| Hit area | Extended to 44px by an invisible `::after` (inset −6px −4px) |
| Hover | Border mist-400, text cream-100 |
| Focus-visible | The two rings |
| Copied | Label becomes "Copied ✓" for 2s, in cream-100; live region "Email copied" (existing CopyEmail logic) |
| Failure | "Select & copy" |

### 4.3 The door: §6

### 4.4 Project card v2

Structure, top to bottom:
1. **Picture well or plate**
2. Number + status chip
3. Title
4. Plain sentence
5. "My role" / "Built with"
6. Links

| Part | Spec |
|---|---|
| Card | cream-100, 2px ink, radius 12, hard shadow `0 6px 0 ink`. Padding 12px around the picture; the text block below has 18/16px padding |
| **Picture well** (`figure.shot`) | 2px ink border, radius 7, overflow hidden. A 26px top bar (cream-200, 2px ink bottom border) with three hollow dots and a mono label (e.g. "Visual CI · review screen", or the site's address). The image is 16:9, `object-fit: cover`, `object-position: 50% 0` (keeps the top of the screenshot). A one-line `figcaption` (13px ink-500) under it |
| **Stand-in** (miniblogs, until the screenshot exists) | The same well. Inside, 45° stripes of cream-100 and cream-200, and the text "STAND-IN · SCREENSHOT TO TAKE / The live miniblogs home page, 1440×810, goes here." **It must never ship.** The build reads `cover` from frontmatter and shows a plate instead if the file is missing (see below) |
| **Language plate** (Ankur) | Dashed 2px ink-400 border on cream-100, matching the "in progress" card. Mono caption "WORKS IN 4 LANGUAGES". A 2×2 grid: English · हिन्दी · मराठी · ગુજરાતી (each in its own script, ~24→34px, with the English name under it in 12px ink-500). Screen readers get one label ("Works in four languages: English, Hindi, Marathi and Gujarati") |
| **Number plate** (BoardScan) | An ink-900 panel (the dark contrast to the cream card), cream text. Caption "ON COMPUTER-MADE BOARDS". Big "89" (Fraunces 64→96px) + italic "of 100 squares", then "read correctly by the small model I trained." Below a rule: "829 KB · model size" and "Laptop · runs on an ordinary CPU" |
| Plate height | min 220px; on desktop the plate takes the spare height, so the text blocks of cards in one row line up. On tablet/phone: natural height |
| Status chip | As v1: Released / Live = mark-good, In progress = amber-800 with a half-filled dot, Finished = ink-500 |
| In-progress card | cream-200, dashed 2px ink border, no shadow, no hover lift |
| Hover (card) | Lift 2px, shadow 8px, 200ms. The picture does not zoom (keeps it calm and cheap) |
| Links | Primary amber pill "Read the case study →" (44px). Its press sinks 3px. Secondary links in ink-blue (`#234B82`) underlined. miniblogs: "Visit the site ↗" + "Code ↗" + "Case study coming soon" |

**Data for pictures** (suggested; the build decides):
- Add an optional `cover` object to project frontmatter: `cover: { src, width, height, alt, caption, label }`.
- No `cover` → use the plate for that slug. Plates are small per-project components; their facts come from the case study.
- Never show the stripes stand-in in production.

**Alt text**:
- Visual CI: "Visual CI's review screen: the approved page and the new one side by side, and a 'What changed' list naming the exact colour and position that moved."
- miniblogs (when shot): "The miniblogs home page: a list of posts in a cozy, retro style."

### 4.5 Step (on cream)
- "Step 1" in mono amber-800 (5.73:1 on cream-100).
- Word in Fraunces h3, ink-900.
- Text in 15px ink-700.
- Dots: cream with a 2px ink border; the first is filled amber-400 (decorative).
- The dashed line is ink-400 (decorative).

### 4.6 Rules (on cream)
A plain 4-column list. Title in Fraunces 600 18px ink-900, text in 15px ink-700. The heading is in Kalam 22px ink-700: "Four rules I keep on my desk:".

### 4.7 Skills flow (new in v2)
- An `<ol>` of five level groups, Expert → Learning, in one wrapping flex row (gap 14px × 32px).
- Each group starts with its name in mono caps, 12px mist-300, plus five 6px dots (amber-400 on, night-600 off, `aria-hidden`), followed by its chips.
- Chips are 36px tall, padding 0 14px, 15px text. They are not interactive and have no hover.

| Group | Chips | Chip style |
|---|---|---|
| Expert ●●●●● | JavaScript | cream-100 fill, ink-900 600 text (14.16:1) |
| Advanced ●●●●○ | TypeScript, React, CSS + Tailwind, Playwright | cream |
| Confident ●●●○○ | Python, Next.js, Node.js, Design systems, Accessibility, Automated testing, GitHub Actions | night-700 fill, cream-100 text (10.90:1), 1px night-600 ring |
| Comfortable ●●○○○ | SQL, PostgreSQL, Docker, i18n, PyTorch, OpenCV, Streamlit | night |
| Learning ●○○○○ | scikit-learn | night |

- Level mapping from `content/skills.ts`: Native → Expert, C2/C1 → Advanced, B2 → Confident, B1 → Comfortable, A2/A1 → Learning.
- Desktop: the title and a one-line explanation in columns 1–3, the flow in columns 4–12. That is about five lines of chips; the whole section is about 380px tall.
- Phone: each group name sits on its own line above its chips.
- Accessibility: the chip lists use `display: contents` for layout, so give them `role="list"` (Safari drops list semantics otherwise), with `aria-label` = the level name.

### 4.8 The open book (new in v2)

| Part | Spec |
|---|---|
| Spread | 2px ink border, radius 6/6/10/10. Under it, a "book block" made of stacked shadows: `0 6px 0 wood-700, 0 8px 0 ink-900, 10px 16px 0 rgb(7 11 22/.35)` |
| Pages | Left cream-100, darkening to `#E6DCC5` at the spine. Right `#E6DCC5` at the spine, to cream-50. A 2px ink line at 25% down the middle |
| Running head | Mono 11px caps ink-500 ("Abhishek Kushwah · About"), with a cream-300 rule under it |
| Chapter title | Mono label "Chapter N" in amber-800 above a Fraunces 600 24px title |
| Body | Newsreader 17→19px / 1.6, ink-700 (9.70:1), max 58ch. Drop cap on each chapter's first paragraph: Fraunces 600 at 2.9em, ink-900, `float: left` |
| What I've built | Rows: name (Instrument Sans 600) in a 110px column + one plain line. Dashed cream-300 separators |
| Reading-now slip | cream-50, 1.5px ink border, radius 4, small hard shadow, −1.2° tilt, max 340px. Label in amber-800; title in Fraunces; author; a 5px progress bar (min 6px fill so page 1 still shows); "p. 1 of 193"; the note in Kalam. Data comes from `getReading()` (live or fallback) |
| Ribbon | Oxblood `#4A2E2A`, 16×72px with a V-notch, hanging from the top edge at 18% from the right. Decorative |
| Page numbers | Mono 11px at the bottom outer corners. Decorative |
| Phone | One column. Both pages are cream-100, separated by a 2px dashed cream-300 line. No spine line, no page numbers |

### 4.9 Letter card + form
As v1 (reuses `ContactCard` with the plain copy). Mero peeks over the top edge, `alt=""`.

### 4.10 Header on "/"
As v1: the glass pill, sticky, no hide-on-scroll, a static ink fill for hover / focus / current, the Popover API menu on phones, and the running board still on phones.

---

## 5. Mero on "/"
As v1: one Mero per view. She is asleep inside the door picture, and peeking over the contact letter (`peek`, 132px / 104px on phones). There is no Mero in the book, because the letter and the door already have her.

---

## 6. The door (v2)

### 6.1 Structure (desktop ≥ 1024)

A single link `a.door` laid out as a column, `width: min(100%, 420px)`, centred in columns 8–12. From top to bottom:

1. Label "THE FULL EXPERIENCE" (mono, mist-400), **left-aligned** with the frame edge (v1 centred it).
2. **Frame**: 10px wood-700 border on top and sides, radius 26/26/0/0, 2px ink rings inside and outside. Aspect 420/470. Inside it:
   - the picture (`object-position: 30% 78%`);
   - a **veil**: `linear-gradient(rgb(13 19 38/.10), transparent 35%, rgb(13 19 38/.45))`.
3. **Sill**: 12px wood-500, 2px ink border, 14px wider than the frame on each side.
4. **Floor light**: 56px tall, 140% of the door's width (centred), `radial-gradient(60% 100% at 50% 0%, rgb(246 197 102/.34), rgb(242 184 75/.12) 45%, rgb(242 184 75/0) 75%)`, opacity .85.
   - It fades to nothing before every edge of its box (horizontally by about 0.63 door widths from the centre, while the box is 0.7 wide; vertically by 42 of 56px). So there are **no hard cut-offs**.
   - It has no `clip-path`, and nothing sits on top of it.
5. **Caption**, 4px below the light: a flex row exactly as wide as the frame.
   - Left: title "Step into the *Midnight Study*" (Fraunces 600 28px; "Midnight Study" in 400 italic amber-400), and under it "This portfolio as a night room you scroll through. Best on a laptop." (15px mist-300, max 30ch).
   - Right: the round amber arrow (52px, 2px ink, hard 4px shadow). Its right edge lines up with the frame's outer right edge.
6. **Focus ring element** (`.door-ring`, inset −10px, same radius as the door: 30/30/18/18): the two rings (`0 0 0 2px ink, 0 0 0 5px amber-300`), opacity 0 until focus-visible.
7. Behind everything: the lamp glow (`::before`, 30% opacity), clipped by `html { overflow-x: clip }`.

Tablet / phone: as v1 (a card with the thumb on the left), with these fixes:
- The thumb is a real grid cell.
- The caption sits in column 2.
- The ring is inset −4px with radius 24px.
- The floor light is hidden.

### 6.2 States ("walking in")

All transitions use only `transform` and `opacity`.

| State | Picture | Veil | Floor light | Glow behind | Arrow | Timing |
|---|---|---|---|---|---|---|
| Default | scale 1 | opacity 1 | opacity .85 | .28 | — | — |
| **Hover** (fine pointer) | `scale(1.04)`, origin 46% 62% (towards the lamp) | opacity .4 (the room brightens) | `scale(1.12, 1.2)`, opacity 1 | .40 | `translateX(4px)` | picture/light 700ms settle; arrow 500ms spring |
| **Focus-visible** | same as hover | same | same | same | same | plus the ring fades in, 200ms |
| **Press** (`:active`) | `scale(1.09)`: the first step in | opacity 0 | (as hover) | (as hover) | `translate(4px, 3px)`, shadow 1px | 180ms (arrow 120ms) |
| Phone press | — | — | — | — | — | card fill night-800 → night-700 (instant) |

After the press, the browser navigates to `/study`. What happens next (cross-fade, arrival in the room) is defined in `design/transitions/SPEC.md`. **Hook for that spec:** the door picture can carry `view-transition-name: study-door` if the transitions designer wants the room to grow out of it. This spec does not set that name.

**Reduced motion** (`prefers-reduced-motion: reduce`):
- Nothing scales or moves.
- Hover and focus only change opacity (the veil lifts, the light and glow brighten), with 150ms transitions.
- Press darkens the arrow to amber-500.
- The focus ring still shows.

### 6.3 The picture
A still picture, as decided in PLAN:
- `door-840.avif` (840×940, ≤ 45 KB) on desktop
- `door-300.avif` (300×340, ≤ 12 KB) on tablet and phone
- WebP fallbacks

Tiny CSS motion over it (z's drifting, lamp glow breathing, caret blinking) is optional and off under reduced motion; on phones only the z's move. Give the desktop picture `fetchpriority="high"` (it may be the LCP element there).

---

## 7. Tokens

Reused from DESIGN.md (colours, fonts, type scale, spacing, pills, focus, motion). New or changed in v2:

```css
:root {
  --section-y: clamp(56px, 2px + 6.5vw, 96px);      /* v2: tighter (was 72→136 in v1 mockup) */
  --stack-gap: clamp(16px, 2vw, 24px);              /* gap between the five section blocks */
  --fs-section: clamp(2rem, 1.6rem + 1.7vw, 3.125rem); /* section titles, 32→50px (was 34→64) */

  /* door */
  --door-w: 420px;
  --door-floor: radial-gradient(60% 100% at 50% 0%, rgb(246 197 102 / .34), rgb(242 184 75 / .12) 45%, rgb(242 184 75 / 0) 75%);
  --door-veil: linear-gradient(180deg, rgb(13 19 38 / .10), rgb(13 19 38 / 0) 35%, rgb(13 19 38 / .45));

  /* paper surfaces */
  --sheet-shadow: 8px 10px 0 rgb(7 11 22 / .45);
  --book-block: 0 6px 0 #4A3426, 0 8px 0 #1E1813, 10px 16px 0 rgb(7 11 22 / .35);
  --page-gutter: #E6DCC5;                           /* page shade at the spine (decorative) */
  --margin-line: rgb(158 47 36 / .35);              /* red margin line on the sheet (decorative) */

  /* picture well */
  --shot-bar-h: 26px;
  --shot-ratio: 16 / 9;
}
```

Contrast pairs added in v2 (all body-text safe):

| Text | Background | Ratio |
|---|---|---|
| ink-700 | `#E6DCC5` (page shade, worst case) | 8.83 |
| ink-900 | cream-100 skill chips | 14.16 |
| amber-800 | cream-100 / cream-50 labels | 5.73 / 6.32 |
| mist-300 | ink-900 number plate | 11.35 |
| cream-50 | ink-900 big number | 15.60 |
| mist-300 | night-800 Copy button | 10.65 |

---

## 8. Motion
As v1 (load fade-up for everything except the h1; scroll entrances with `animation-timeline: view()` where supported; card lift; pills). Changes in v2:
- The door states in §6.2 replace v1's door hover.
- Project pictures do not zoom on hover.
- Plates do not animate.
- The book does not open or flip on "/". It is a still object; the Study owns page turns.

Reduced motion: no movement anywhere; opacity changes of 150ms or less.

---

## 9. Accessibility
As v1. In addition, for v2:
- Every target is 44px or larger (the quiet Copy button uses a padded hit area).
- Pictures have real alt text; plates have one `aria-label`; the stand-in never ships.
- The book's running heads, page numbers and ribbon are `aria-hidden`. The chapters are `article`s with `h3`s.
- Sticky notes: the struck-through idea has visually hidden "Dropped:" text.
- Language names in the Ankur plate carry `lang` (`hi`, `mr`, `gu`).

---

## 10. Pictures and budgets (phone first)

| Picture | Source | Shown at (CSS px) | Files to make | Budget | Loading |
|---|---|---|---|---|---|
| Door (desktop) | Study hero still | 400×448 inside the frame | `door-840.avif` 840×940 + WebP | ≤ 45 KB | eager, `fetchpriority="high"` (≥ 1024 only) |
| Door (phone/tablet) | same | 86×100 / 136×153 | `door-300.avif` 300×340 + WebP | ≤ 12 KB | eager |
| Visual CI | `public/work/visual-ci/what-changed.webp` (1326×1005, 36 KB, already on main) | 7-col card: ~760×428 (16:9 crop, top) · phone ~331×186 | Let `next/image` make 384 / 768 / 1080 / 1536 wide AVIF+WebP; `sizes="(min-width:1024px) 760px, calc(100vw - 64px)"` | ≤ 60 KB at 1536; ≤ 20 KB at 768 | lazy |
| miniblogs | **to take**: the live site home at 1440×810 (16:9), header and page top | same as Visual CI | `public/work/miniblogs/home.webp` 1440×810 (source), then next/image sizes as above | source ≤ 90 KB; ≤ 60 KB at 1536; ≤ 20 KB at 768 | lazy |
| Mero peek | `assets/mero/peek.png` | 132 / 104px wide | AVIF/WebP 264px wide | ≤ 15 KB | lazy |
| Ankur, BoardScan | none (plates are text) | — | — | 0 KB | — |

Fonts added by v2, all below the fold and none preloaded:
- **Newsreader** (book body): roman 400 + italic, latin subset, ≈ 30 KB.
- **Noto Serif Devanagari** and **Noto Serif Gujarati**, subset to the exact characters of "हिन्दी मराठी" and "ગુજરાતી" (Google Fonts `text=` subsetting, or self-hosted subsets): ≈ 2–5 KB each, `display: swap`.
- If the subset fonts are not wanted, the plate still works with system fonts; the shapes will just look less matched.

Page budget on a phone (first view): our own JS ≤ 15 KB gzipped; images above the fold ≈ 12 KB; fonts as DESIGN.md. Everything else is lazy. Target: Lighthouse mobile ≥ 95 performance, 100 accessibility. This has not been measured: nothing is built yet.

---

## 11. Copy (plain words)

| Place | Text |
|---|---|
| Hero label | B.Tech CSE · VIT · 2024–2028 |
| h1 | Abhishek Kushwah / *full-stack developer, design-first.* |
| Statement | I **listen** first, **design** what you need, **build** it end to end with React, Next.js and Postgres, and **ship** it to real people. |
| Hand note (desktop/tablet, mist) | Your site, my style, and code that goes the extra mile. |
| Buttons | Résumé (PDF) · See my work · Copy |
| Door | THE FULL EXPERIENCE · Step into the *Midnight Study* · This portfolio as a night room you scroll through. Best on a laptop. |
| Projects | **Projects.** *What I've built, in plain words.* · For each one: what it does, what my part was, and the tools I used. The case study tells the full story. |
| Picture captions | Visual CI: "Before and after, side by side: the heading and the button changed colour." (the 16:9 crop shows only the top of the screenshot) · miniblogs: "The live site: sign in, then write, edit and delete your own posts." |
| Plates | Ankur: "WORKS IN 4 LANGUAGES" · BoardScan: "ON COMPUTER-MADE BOARDS", "89 of 100 squares", "read correctly by the small model I trained.", "829 KB · model size", "Laptop · runs on an ordinary CPU" |
| Card labels | My role · Built with · Read the case study · Live demo ↗ · Visit the site ↗ · Code ↗ · Case study coming soon |
| Status words | Released · Live · In progress · Finished |
| Under projects | Prefer pictures? See these projects in the Midnight Study → |
| How I work | **How I work.** *One real project, five steps.* · How I built Visual CI: a tool that checks whether a website still looks right after every change. · Step 1 Listen … Step 5 Measure · "Four rules I keep on my desk:" |
| Skills | **Skills.** *Strongest first.* · The dots show how well I know each one, from five (every day) to one (learning). · Expert · Advanced · Confident · Comfortable · Learning |
| About | **About me.** *The short book.* · Chapter 1 Origins · Chapter 2 On design · Chapter 3 Education · Chapter 4 What I've built · Reading now |
| Contact | **Let's work together.** *Tell me what you're making.* · A project, a role or just a question. It comes straight to my inbox. |
| Form | Dear Abhishek, · Send a message · Send message · Sent. Thanks, I'll reply soon. |
| Footer | Thanks for reading. *The study light is still on.* · Back to top ↑ · Step into the Midnight Study |

The four "What I've built" lines in the book are shortened from `content/about/experience.mdx` (`plain`). Use them as written above, or render the `plain` field as is, which is longer.

---

## 12. Handoff notes
- Start from `app/quick/page.tsx` (most of the data plumbing exists). The section order changes to Projects, How I work, Skills, About, Contact.
- Project pictures: add `cover` to the frontmatter (§4.4). Plates are two small server components (`LanguagePlate`, `NumberPlate`); keep them free of client JS.
- The skill groups need a `PLAIN_RUNG` mapping (5 rungs), separate from `PLAIN_LEVEL_WORDS`.
- The About book renders `origins.mdx` and `design-beliefs.mdx` bodies with a plain MDX renderer (no `Move`/`Note` components there). Education uses its MDX; "What I've built" uses the short lines.
- Use real `<button type="button">` for Copy, and keep the form's no-JS POST working (PLAN milestone 2).

## 13. Things I could not check (no render) — please look at these first
1. **Hero fold at 1440×900**: the door caption may end close to the bottom edge (estimate y ≈ 830).
2. **Card heights in the project rows**: settled 2026-12-22: the plate grows to fill the row. Images need `height: auto`, or their height attribute stretches them.
3. **Skills flow**: how the Confident group wraps at 1440 (it may take two lines). It is fine if it does; it just should not leave a single chip alone on a line. If it does, cut the flow's gap to 24px.
4. **Book page balance**: the left page (Origins + On design) is longer than the right page. If the gap at the bottom of the right page is large, move "On design" to the right page above Education.
5. **Indic fonts**: the mockup loads Noto Serif Devanagari/Gujarati from Google. If a glyph shows as a box, the font did not load.
6. **Door states**: hover, focus (Tab to it) and press (hold the mouse down) all need a look in a real browser.
