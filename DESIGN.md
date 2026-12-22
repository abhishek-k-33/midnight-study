# The Midnight Study — Design Spec (milestone D)

Source of truth for **what** the site is: `PORTFOLIO_BRIEF.md` (v2). How it is built: `PLAN.md`.
This file is **how it looks, moves and behaves**. Developers should not need to guess any value.
Sketches: `design/room-desktop.svg`, `design/room-mobile.svg`.

Words used below:
- **Room** = the illustrated night study (SVG art), the background world.
- **Paper** = cream objects in the room that hold text (pages, cards, pills, notes).
- **Camera** = the scroll-driven move/zoom across the room on desktop.
- **Token** = a named design value (a CSS variable), e.g. `--c-amber-400`.

---

## 1. Visual direction

**One sentence:** a quiet study at midnight, lit by a single desk lamp. Warm amber light falls on cream paper and dark wood. Everything outside the light sinks into deep night blue.

**What makes it distinctive**
1. **The lamp is the lighting system and the reveal system.** Objects far from the lamp are drawn as faint cream outlines. When the camera reaches them, the light "arrives" and they fill with colour. Content literally appears when the light reaches it.
2. **All content lives on paper.** Text is never floating on a gradient. It sits on things you would find on a desk: a page, an index card, a sticky note, a book, a paper pill. Ink on cream inside the light; cream on navy only for the big headlines on the wall.
3. **Two hands at work.** Typeset serif (the book) next to handwriting (Abhishek's notes in the margins). Print discipline plus a personal scribble.
4. **Mero's two amber eyes.** In the dark parts of the room you mostly see two glowing eyes. They lead you on. The eye amber is the site accent.
5. **The chess book.** Clicking a project flips the board over and you land on a page from an annotated games book.

**Avoid (generic patterns)**
- No purple/blue gradients, no glassmorphism, no neon glows, no "glow blobs" behind text.
- No centred hero + three feature cards. No icon-in-circle feature grids.
- No pure white (`#FFF`) or pure black (`#000`) anywhere. Paper is cream, ink is warm.
- No soft, blurry drop shadows on paper UI. Shadows are hard offset (paper tokens) or flat shapes (room).
- No stock photos, no 3D renders, no emoji as icons.
- Do not copy deckerj.com's look: no white page, no electric blue/pink/green, no Bricolage, no Reenie Beanie, no stippled-head-with-hat motif. We take its **techniques** (pill header, scroll-filled sentence, stepper with one real project, margin notes) and redraw them in the room.

---

## 2. Colour

Always night. There is no light theme (a "lamp off" darker mode is a later nice-to-have).

### 2.1 Tokens

| Token | Hex | Role |
|---|---|---|
| `--c-night-950` | `#070B16` | Deepest shadow: page edges, vignette, room corners, flat cast shadows (at 40–60% opacity) |
| `--c-night-900` | `#0D1326` | **Page background**, `/` background, behind the room |
| `--c-night-800` | `#151E38` | Room wall (upper), dark panels |
| `--c-night-700` | `#202D50` | Wall lower half, monitor bezel, dark surfaces inside the room |
| `--c-night-600` | `#31426E` | Hairlines and dividers on night, unlit outlines |
| `--c-mist-300` | `#C7D0E4` | Secondary text on night (sublines, captions) |
| `--c-mist-400` | `#8E9BB8` | Muted half of two-tone headlines on night; meta text |
| `--c-mist-500` | `#6E7594` | Unfilled words of the statement sentence (large text only) |
| `--c-cream-50` | `#F7F1E3` | Brightest paper: inputs, paper directly under the lamp, flashcard front |
| `--c-cream-100` | `#EFE6D2` | **Paper base**: pills, book pages, cards; also cream text on night |
| `--c-cream-200` | `#E2D5BA` | Aged paper: pressed pill, page gutters, light chess squares |
| `--c-cream-300` | `#CFC0A0` | Paper edges, page stack lines, tape |
| `--c-ink-900` | `#1E1813` | **Ink**: text on paper, pill borders, hard shadows, room outlines |
| `--c-ink-700` | `#3D352C` | Secondary text on paper |
| `--c-ink-500` | `#5C5145` | Muted text on paper (meta, captions, running header) |
| `--c-ink-400` | `#7A6E5F` | Decorative ink only (hatching, rules, placeholder text ≥ 18px) |
| `--c-amber-300` | `#F6C566` | Lamp core, focus ring outer, glow centre |
| `--c-amber-400` | `#F2C15A` | **Lamp amber**: accent, Copy button, cat eyes, links on night, legal-move dots |
| `--c-amber-500` | `#D9A13B` | Pressed amber, warm rim light |
| `--c-amber-600` | `#C9803A` | Deep amber: lamp shade, cat rim stroke, decorative only on cream |
| `--c-amber-800` | `#7A4F0E` | Amber **text** on cream (amber pencil marks, "Copied ✓", Lesson label) |
| `--c-wood-800` | `#2A1E19` | Desk/shelf in shadow |
| `--c-wood-700` | `#4A3426` | Desk/shelf base |
| `--c-wood-500` | `#6B4A33` | Desk/shelf lit by the lamp |
| `--c-square-dark` | `#75543E` | Dark chess squares (walnut) |
| `--c-square-light` | `#E2D5BA` | Light chess squares (= cream-200) |
| `--c-mark-good` | `#246342` | `!!` and `!` marks, "1–0", success text on cream |
| `--c-mark-bad` | `#9E2F24` | `?` and `?!` marks, "0–1", errors on cream |
| `--c-mark-idea` | `#234B82` | `!?` mark, **links on cream** (ink-blue, like a fountain pen) |
| `--c-mark-good-night` | `#7FC79A` | Success text on night (e.g. "live" dot label) |
| `--c-mark-bad-night` | `#F08C78` | Error text on night |
| `--c-link-night` | `#F2C15A` | Links on night (= amber-400, always underlined) |
| `--c-spine-sbr` | `#C49A52` | Steel Ball Run spine (dusty sand) |
| `--c-spine-oxblood` | `#4A2E2A` | Book spine |
| `--c-spine-teal` | `#2F4A47` | Book spine |

Lamp light gradient (one shared definition, used by CSS and SVG):
```
--lamp-glow: radial-gradient(closest-side,
  rgb(246 197 102 / .55) 0%, rgb(242 184 75 / .28) 35%,
  rgb(201 128 58 / .10) 65%, rgb(14 20 36 / 0) 100%);
```

### 2.2 Contrast (WCAG 2.x, computed)

Palette **C** locked 2026-12-06 (Gemini's "Indigo Ink & Brass Lamp" values, with our warmer amber kept for the lamp light: amber-300 `#F6C566`, amber-600 `#C9803A` and the `--lamp-glow` gradient). Ratios below recomputed for these values.

Body-text safe means ≥ 4.5:1. Large-text means ≥ 3:1 and only for text ≥ 24px regular or ≥ 18.66px bold. UI-only means non-text (borders, icons, focus rings), which needs ≥ 3:1.

**On night (`#0D1326` page / `#151E38` wall / `#202D50` panel)**

| Text | on night-900 | on night-800 | on night-700 | Allowed use |
|---|---|---|---|---|
| cream-100 `#EFE6D2` | 14.86 | 13.27 | 10.90 | Body-text safe |
| cream-50 `#F7F1E3` | 16.38 | 14.63 | 12.01 | Body-text safe |
| mist-300 `#C7D0E4` | 11.92 | 10.65 | 8.74 | Body-text safe |
| mist-400 `#8E9BB8` | 6.62 | 5.91 | 4.85 | Body-text safe (two-tone muted line, meta) |
| mist-500 `#6E7594` | 4.07 | 3.64 | 2.99 | **Large text only, on night-900/800** (faint statement words); decoration on night-700 |
| amber-400 `#F2C15A` | 11.03 | 9.85 | 8.08 | Body-text safe |
| amber-300 `#F6C566` | 11.51 | 10.27 | 8.44 | Body-text safe |
| amber-500 `#D9A13B` | 8.00 | 7.15 | 5.87 | Body-text safe |
| amber-600 `#C9803A` | 5.83 | 5.20 | 4.27 | **Large text only** (keep it decorative) |
| mark-good-night `#7FC79A` | 9.26 | 8.27 | 6.79 | Body-text safe |
| mark-bad-night `#F08C78` | 7.67 | 6.85 | 5.62 | Body-text safe |

**On paper (`#EFE6D2` base; `#F7F1E3` bright; `#E2D5BA` aged)**

| Text | on cream-100 | on cream-50 | on cream-200 | Allowed use |
|---|---|---|---|---|
| ink-900 `#1E1813` | 14.16 | 15.60 | 12.10 | Body-text safe |
| ink-700 `#3D352C` | 9.70 | 10.69 | 8.29 | Body-text safe |
| ink-500 `#5C5145` | 6.23 | 6.86 | 5.32 | Body-text safe |
| ink-400 `#7A6E5F` | 4.01 ✗ | 4.42 ✗ | 3.42 ✗ | **Large text only**; placeholders use ink-500 |
| amber-800 `#7A4F0E` | 5.73 | 6.32 | 4.90 | Body-text safe |
| mark-good `#246342` | 5.76 | 6.35 | 4.92 | Body-text safe |
| mark-bad `#9E2F24` | 5.86 | 6.46 | 5.01 | Body-text safe |
| mark-idea `#234B82` | 7.05 | 7.77 | 6.02 | Body-text safe |
| amber-600 `#C9803A` | 2.55 ✗ | 2.81 ✗ | 2.18 ✗ | **Never text on paper.** Decoration only |
| amber-400 `#F2C15A` | 1.35 ✗ | 1.49 ✗ | 1.15 ✗ | **Never text or lone border on paper** |

**Filled elements**

| Pair | Ratio | Use |
|---|---|---|
| ink-900 on amber-400 | 10.50 | Copy button, amber pills, active stepper pill |
| ink-900 on amber-300 | 10.96 | Hover of amber buttons |
| cream-100 on ink-900 | 14.16 | Nav highlight (ink), tooltips |
| amber-300 on ink-900 | 10.96 | Amber caret / labels on ink |
| cream-100 on square-dark | 5.47 | Coordinates on dark squares |
| ink-900 on square-light | 12.10 | Coordinates on light squares |
| amber-400 vs square-dark | 4.06 | Legal-move dot on dark squares (UI ≥ 3) |
| ink-900 on spine-sbr | 6.77 | SBR spine lettering |
| cream-100 on spine-oxblood | 9.86 | Spine lettering |
| cream-100 on spine-teal | 7.72 | Spine lettering |
| cream-100 on mark-good | 5.76 | Result chip 1–0 |
| cream-100 on mark-bad | 5.86 | Result chip 0–1 |

**Rule:** if a pair is not in these tables, do not use it for text. Ask the designer.

---|---|---|---|---|
| cream-100 `#EFE6D2` | 14.39 | 12.60 | 10.75 | Body-text safe everywhere |
| cream-50 `#F7F1E3` | 16.15 | — | — | Body-text safe |
| mist-300 `#C7D0E4` | 9.94 | 8.70 | 7.43 | Body-text safe |
| mist-400 `#8E9BB8` | 6.20 | 5.43 | 4.63 | Body-text safe (two-tone muted line, meta) |
| mist-500 `#6E7594` | 4.05 | — | — | **Large text only** (≥ 24px, e.g. faint words on night) |
| amber-400 `#F2C15A` | 10.25 | 8.98 | — | Body-text safe (links, labels) |
| amber-300 `#F6C566` | — | 10.02 | — | Body-text safe |
| amber-500 `#D9A13B` | 7.74 | — | — | Body-text safe |
| amber-600 `#C9803A` | 5.80 | — | — | Body-text safe, but keep it decorative |
| mark-good-night `#7FC79A` | 9.21 | — | — | Body-text safe |
| mark-bad-night `#F08C78` | 7.63 | — | — | Body-text safe |

**On paper (`#EFE6D2` base; `#F7F1E3` bright; `#E2D5BA` aged)**

| Text | on cream-100 | on cream-50 | on cream-200 | Allowed use |
|---|---|---|---|---|
| ink-900 `#1E1813` | 13.59 | 15.25 | 11.92 | Body-text safe |
| ink-700 `#3D352C` | 9.44 | — | — | Body-text safe |
| ink-500 `#5C5145` | 5.52 | — | 4.84 | Body-text safe (meta, captions) |
| ink-400 `#7A6E5F` | 3.90 | — | — | **Large text only**; placeholders must use ink-500 instead |
| amber-800 `#7A4F0E` | 4.98 | — | 4.37 ✗ | Body-text safe **on cream-100/50 only** |
| mark-good `#246342` | 4.97 | — | 4.36 ✗ | Body-text safe **on cream-100/50 only** |
| mark-bad `#9E2F24` | 5.15 | — | 4.52 | Body-text safe |
| mark-idea `#234B82` | 6.53 | 7.33 | 5.73 | Body-text safe (links on paper) |
| amber-600 `#C9803A` | 2.48 ✗ | — | — | **Never text on paper.** Decoration only |
| amber-400 `#F2C15A` | 1.40 ✗ | — | 1.23 ✗ | **Never text or lone border on paper** |

**Filled elements**

| Pair | Ratio | Use |
|---|---|---|
| ink-900 on amber-400 | 9.68 | Copy button, amber pills in the statement, active stepper pill text |
| ink-900 on amber-300 | 10.81 | Hover state of amber buttons |
| cream-100 on ink-900 | 13.59 | Nav highlight pill (ink fill, cream text), tooltips |
| amber-300 on ink-900 | 10.81 | Amber caret / labels on ink |
| cream-100 on square-dark | 5.12 | Coordinates (a–h, 1–8) on dark squares |
| ink-900 on square-light | 11.92 | Coordinates on light squares |
| amber-400 vs square-dark | 3.65 | Legal-move dot on dark squares (UI ≥ 3 ✓) |
| ink-900 vs square-light | 11.92 | Legal-move dot ring on light squares (UI ✓) |
| ink-900 on spine-sbr | 7.35 | SBR spine lettering |
| cream-100 on spine-oxblood / spine-teal | 9.60 / 7.51 | Other spine lettering |
| cream-100 on mark-good / mark-bad | 4.97 / 5.15 | Result chips (1–0 / 0–1) with cream text |

**Rule:** if a pair is not in these tables, do not use it for text. Ask the designer.

---

## 3. Typography

### 3.1 Families (all free, self-hosted with `next/font`)

| Role | Font | Why |
|---|---|---|
| **Display** | **Fraunces** (variable: `wght` 300–800, `opsz` 9–144, `SOFT` 0–100) | Warm old-style serif with a soft, slightly playful shape. It feels like a book title and like handwriting's well-dressed cousin. The `opsz` axis gives sharp headlines at 80px and sturdy small spine titles. Used for: hero, section titles, chess-book titles and move headings, book spines, numbers ("0 in 3 months"). |
| **Book text** | **Newsreader** (variable: `wght` 300–700, `opsz` 6–72, roman + italic) | Made for long reading on screen, newspaper/book feel (thefold's choice, which Abhishek liked). Used for long body text on paper: case studies, About chapters. Loaded only on those views. |
| **UI text** | **Instrument Sans** (variable: `wght` 400–700, `wdth` 75–100) | Clean, slightly narrow grotesk with character. Quiet next to Fraunces. Used for nav, pills, buttons, forms, small room text, `/quick` body. Not Inter (generic), not Bricolage (deckerj). |
| **Mono** | **IBM Plex Mono** (400, 500) | Clear figures for chess notation (`12. Nf3`), code, square names, tags, live data numbers. Has true italics and a slashed zero. |
| **Handwriting** | **Kalam** (400, 700) — chosen by Abhishek 2026-12-06 from 8 free fonts (`design/fonts-board.png`) | Natural felt-pen handwriting, readable at small sizes. It also covers **Devanagari**, so notes can include Hindi (नमस्ते) in the same hand. Final choice (no custom handwriting font). |
| **Greeting scripts** | Noto Serif JP / Noto Serif Devanagari (Korean dropped: not one of Abhishek's languages), **subset to the exact greeting characters** (Google Fonts `text=` subsetting, ~2–6 KB each) | So こんにちは / नमस्ते in the hello cycle match the serif. Loaded after first paint. |

Chess figurines (♘ ♗ ♖ ♕ ♔) are **inline SVG icons** drawn in our piece style, not font glyphs. Fonts render them inconsistently.

```css
--font-display: "Fraunces", "Iowan Old Style", Georgia, serif;
--font-book:    "Newsreader", "Iowan Old Style", Georgia, serif;
--font-ui:      "Instrument Sans", system-ui, -apple-system, "Segoe UI", sans-serif;
--font-mono:    "IBM Plex Mono", ui-monospace, "SFMono-Regular", Menlo, monospace;
--font-hand:    "Kalam", "Comic Neue", "Bradley Hand", cursive;
```

Fraunces settings: headlines `font-variation-settings: "SOFT" 50, "WONK" 0`, `font-optical-sizing: auto`. Spines and small caps labels: `"SOFT" 0` (crisper).

### 3.2 Type scale (fluid between 375px and 1440px)

| Token | Value | 375 → 1440 | Font / weight | Line height | Tracking |
|---|---|---|---|---|---|
| `--fs-display-xl` | `clamp(2.5rem, 1.62rem + 3.756vw, 5rem)` | 40 → 80px | Fraunces 600 / 400 italic | 1.0 | -0.025em |
| `--fs-display-l` | `clamp(2.125rem, 1.465rem + 2.817vw, 4rem)` | 34 → 64px | Fraunces 600 / 400 italic | 1.04 | -0.02em |
| `--fs-display-m` | `clamp(1.75rem, 1.222rem + 2.254vw, 3.25rem)` | 28 → 52px | Fraunces 500 (statement) | 1.18 | -0.015em |
| `--fs-book-title` | `clamp(2rem, 1.472rem + 2.254vw, 3.5rem)` | 32 → 56px | Fraunces 600 | 1.05 | -0.02em |
| `--fs-h2` | `clamp(1.5rem, 1.28rem + 0.939vw, 2.125rem)` | 24 → 34px | Fraunces 600 | 1.15 | -0.01em |
| `--fs-h3` | `clamp(1.25rem, 1.162rem + 0.3756vw, 1.5rem)` | 20 → 24px | Fraunces 600 | 1.25 | -0.005em |
| `--fs-body-l` | `clamp(1.125rem, 1.059rem + 0.2817vw, 1.3125rem)` | 18 → 21px | Instrument Sans 400 | 1.5 | 0 |
| `--fs-body` | `clamp(1rem, 0.956rem + 0.1878vw, 1.125rem)` | 16 → 18px | Instrument Sans 400 | 1.55 | 0 |
| `--fs-book-body` | `clamp(1.0625rem, 1.018rem + 0.1878vw, 1.1875rem)` | 17 → 19px | Newsreader 400 (`opsz` auto) | 1.6 | 0.003em |
| `--fs-small` | `clamp(0.875rem, 0.853rem + 0.0939vw, 0.9375rem)` | 14 → 15px | Instrument Sans 500 | 1.45 | 0.005em |
| `--fs-label` | `clamp(0.75rem, 0.728rem + 0.0939vw, 0.8125rem)` | 12 → 13px | Plex Mono 500, UPPERCASE | 1.3 | 0.08em |
| `--fs-hand-l` | `clamp(1.375rem, 1.199rem + 0.7512vw, 1.875rem)` | 22 → 30px | Kalam 400 | 1.15 | 0 |
| `--fs-hand` | `clamp(1.125rem, 1.037rem + 0.3756vw, 1.375rem)` | 18 → 22px | Kalam 400 | 1.2 | 0 |

Fixed UI sizes (not fluid, so controls stay predictable): nav links 15px Instrument Sans 600; pill text 15px/600; button text 16px/600; mono tags 12px/500 caps; form labels 14px/600; inputs 16px (prevents iOS zoom).

Rules:
- Measure (line length): body 60–70ch (`max-width: 66ch`); book columns 36–42ch each.
- Never set body text below 16px; mono labels never below 12px, and labels never carry essential meaning alone.
- Numerals: `font-variant-numeric: tabular-nums` in scoresheet and stats; `oldstyle-nums` in book body.
- Use real typographic characters: `–` for 1–0, `½`, `’`, `…`, `×`.

### 3.3 Two-tone headline treatment

Statement first, muted follow-up second. Two lines, same size, **different voice**:

| | Line 1 (statement) | Line 2 (follow-up) |
|---|---|---|
| On night | cream-100, Fraunces 600, roman | mist-400, Fraunces 400 **italic** |
| On paper | ink-900, Fraunces 600, roman | ink-500, Fraunces 400 **italic** |

- Headlines use `text-wrap: balance` and `hyphens: none`. On mobile the italic line may wrap to two lines; that is fine.
- Always a real line break between the parts (`<span class="tt-a">` + `<span class="tt-b">` inside one `<h1>/<h2>`), so screen readers read one sentence.
- Line 2 is indented by one "em" on desktop (`padding-inline-start: 1em`) — a small stagger (borrowed from atlasmotion's broken headlines, toned down). No indent on mobile.
- Hero (decided 2026-12-06): "**Your site, my style,** / *and code that goes the extra mile.*" Subline: "Abhishek Kushwah · full-stack developer, design-first." Other examples · "**Projects.** / *Every piece has a story.*" · "**Your move.**" (one tone only, the exception).

---

## 4. Space, grid and layout

### 4.1 Spacing scale (4px base)

| Token | px | Typical use |
|---|---|---|
| `--sp-1` | 4 | icon–text gap in pills, hairline offsets |
| `--sp-2` | 8 | inner gaps in pills, tag padding |
| `--sp-3` | 12 | list row inner gap |
| `--sp-4` | 16 | card padding (mobile), field gap |
| `--sp-5` | 24 | grid gutter (desktop), card padding |
| `--sp-6` | 32 | between paragraph groups |
| `--sp-7` | 48 | headline → content gap |
| `--sp-8` | 64 | between blocks in a section |
| `--sp-9` | 96 | section padding (tablet) |
| `--sp-10` | 128 | section padding (desktop) |
| `--sp-11` | 192 | breathing room around the statement |

Section padding: `--section-y: clamp(64px, 4px + 8.5vw, 128px)`.

### 4.2 Breakpoints and grid

Designed at **1440 / 768 / 375**.

| Name | Min width | Columns | Gutter | Outer margin | Motion mode |
|---|---|---|---|---|---|
| base | 0 | 4 | 16px | 20px | vertical walk |
| `sm` | 480 | 4 | 16px | 24px | vertical walk |
| `md` | 768 | 8 | 20px | 32px | vertical walk (richer parallax) |
| `lg` | 1024 | 12 | 24px | 36px | **desktop camera** (if height ≥ 640px and `pointer: fine`) |
| `xl` | 1440 | 12 | 24px | 36px | desktop camera |

- Outer margin token: `--margin: clamp(20px, 2.5vw, 36px)` (matches identia's ~36px).
- Max widths: `--max-page: 1368px` (content inside the 1440 frame), `--max-text: 66ch`, `--max-book: 1120px` (open chess book, two pages), `--max-popup: 380px`.
- Rounded inset panels (identia): scenes that hold text-only blocks sit in a panel inset 8px from the viewport edge, radius 20px, fill night-800. Used on `/` and on mobile section intros, not inside the room.
- Camera mode falls back to vertical walk on touch laptops/tablets that report `pointer: coarse`, and on short windows (< 640px tall).

### 4.3 Asymmetric text-area system (from identia, used for section intros, `/`, summary boxes, "All projects")

Nothing is centred by default (the statement sentence is the one exception).

```
DESKTOP (12 cols)
| col 1 ───────── 5 |  6 (air)  | 7 ─────────────── 12 |
| Two-tone title    |           | Body text (max 46ch)  |
|                   |           | [Primary pill] link → |
──────────────────────────── hairline (1px night-600 / ink-400 at 40%)
| 01 | Pixel Sentinel  | One line description ............ | Queen ♕ |  → |
──────────────────────────── hairline
TABLET (8 cols): title cols 1–8, body cols 3–8 below it.
MOBILE (4 cols): everything stacks, same left margin. No indents.
```

- **List rows** (All projects): full width, min-height 72px, grid `48px | 1fr | 2fr | auto | 24px` (number · title · one line · tag · arrow). Hairline above and below. Hover: row background lifts to night-800 (or cream-200 on paper), arrow moves 4px right (springy). On mobile: `number | title + line stacked | arrow`.
- **Stats rows** (Final position numbers): numbers in Fraunces 600 `--fs-h2`, label in mono below, thin vertical rules (1px) between items.

### 4.4 Room composition: desktop camera → mobile vertical walk

The room is one illustrated "world" (SVG layers) of **2880 × 1800 world units** (2 × the 1440×900 frame). The camera is a transform (`translate` + `scale`) on the world layer. Text content is **not** inside the world: it lives in normal HTML sections that are positioned over the scene when the camera settles ("anchors").

```
WORLD MAP (desktop, 2880 × 1800)
+------------------------------------------------------------------------------------------------+
| LEFT WALL                         | BACK WALL                                 | RIGHT WALL      |
|  ┌─────────────┐                  |      ( oval engraving portrait )          |  ┌──────────┐   |
|  │ BOOKSHELF   │  [cork board]    |              ╲  lamp arm                  |  │ window?  │   |
|  │ ▌▌▌▐▌▌▌▌    │  flashcards +    |               ╲__ ◓ LAMP                  |  │ (open Q) │   |
|  │ ▌▌▌▌▌▌▐▌    │  mini piece      |   ┌───────────┐  ·cone·     ◉ record      |  └──────────┘   |
|  │ ▌▌▐▌▌▌▌▌    │  tokens, threads |   │  MONITOR  │ · · · · ·   player        |                 |
|  └─────────────┘                  |   └─────┬─────┘  paper    ✉ envelope      |  side table:    |
|                                   | ════════╧══ DESK ═══════════════════════  |  CHESSBOARD +   |
|                                   |    keyboard + sleeping MERO               |  scoresheet     |
+------------------------------------------------------------------------------------------------+

CAMERA KEYFRAMES (centre x, centre y, scale) — world units
 0 Hero          (1440, 820, 1.00)  wide: back wall + desk, portrait upper-left of centre
 1 Statement     (1450, 1080, 1.90) push in to the paper on the desk
 2 Projects      (2420, 1250, 1.55) pan right/down to the chess side table
 3 How I work    (1240, 900, 1.70)  back to the monitor
 4 About         ( 420, 820, 1.45)  pan left to the bookshelf
 5 Skills        ( 980, 760, 1.55)  cork board next to the shelf
 6 Contact       (1700, 1060, 1.60) envelope + record player corner of the desk
```

Scroll length per section (desktop, in viewport heights): Hero 1.5 · Statement 2.0 · Projects 1.5 (+ free interaction, not pinned beyond that) · How I work 5.0 (1.0 per step) · About 1.5 · Skills 1.5 · Contact 1.2. The camera moves only in the first ~40% of each section; the rest is "settled" time for reading and clicking.

**Mobile vertical walk.** The same objects, stacked top to bottom as "vignettes" (cropped pieces of the same art), each full width. Mero is not in the gutter; she sits in a place inside some sections (§8.4). No horizontal movement, no zoom, light parallax (max 24px).

```
MOBILE (375 wide)
┌─────────────────────┐
│ [AK] pill   [Menu]  │  header
│ Hello · こんにちは   │
│ Your site, my style,│  two-tone headline (on night)
│ and code that goes… │
│ [See my work]       │
│  (portrait oval)    │  wall vignette, lamp glow top-right
│  ══ desk ══ Mero zz │  desk vignette: keyboard + sleeping cat
├─────────────────────┤
│  paper: statement   │  full-width paper sheet
├─────────────────────┤
│ Projects. / Every…  │
│ ┌─8×8 board────────┐│  full bleed minus 8px each side
│ └──────────────────┘│
│ scoresheet card     │
│ All projects list   │
├─────────────────────┤
│ phone-sized monitor │  How I work: steps stacked
│ step 1..5 frames    │
│ 4 index cards (1col)│
├─────────────────────┤
│ bookshelf (2 rows,  │  spines scroll horizontally if needed
│ spines 48px wide)   │
├─────────────────────┤
│ flashcard stack     │  swipe/tap
├─────────────────────┤
│ Your move.          │  envelope + Mero sitting
│ [Offer a draw]      │
│ To be continued ⟵   │
└─────────────────────┘
```

Tablet (768): same stack as mobile, but each vignette is wider (8 cols), the board is 560px max and centred in its column, the bookshelf shows on one row, and the How I Work monitor is tablet-sized with notes around it.

---

## 5. Components

### 5.0 Shared pill baseline ("paper token")

```css
--pill-h: 48px;            /* 44px below 768 */
--pill-radius: 999px;
--pill-border: 2px solid var(--c-ink-900);
--pill-shadow: 0 4px 0 var(--c-ink-900);       /* hard, no blur */
--pill-shadow-hover: 0 5px 0 var(--c-ink-900);
--pill-shadow-pressed: 0 0 0 var(--c-ink-900);
```

| State | Fill | Transform | Shadow | Notes |
|---|---|---|---|---|
| default | cream-100 | none | 0 4px 0 ink | text ink-900, 15px/600 Instrument Sans |
| hover | cream-50 | `translateY(-1px)` | 0 5px 0 ink | 200ms ease-settle |
| focus-visible | cream-50 | as hover | pill shadow **plus** focus ring (§10.1) | |
| pressed (`:active`) | cream-200 | `translateY(4px)` | 0 0 0 ink | 120ms, release 300ms spring |
| disabled | cream-200 | none | 0 2px 0 ink-400 | text ink-500, border ink-400, `cursor: not-allowed` |

Amber variant (Copy, "See my work", "Offer a draw"): fill amber-400, hover amber-300, pressed amber-500; text ink-900; same border and shadow.

### 5.1 Header (one glass pill with a running chessboard) — decided 2026-12-06

Mockup: `design/header-glass-wide.html` (version C) + `.webm`. Layout: fixed, `top: 16px`, left/right `--margin`. **One** frosted-glass pill, height 58px (52px below 768), holds everything: logo chip left, nav chip centred, then email + Copy, and Quick view on the right. z-index above the room, below dialogs.

**Glass** — `background: linear-gradient(rgb(247 241 227 / .86), rgb(239 230 210 / .74))`, `backdrop-filter: blur(14px) saturate(1.3)`, border `1.5px solid rgb(255 255 255 / .55)`, shadows `inset 0 1px 0 rgb(255 255 255 / .7), inset 0 -1px 0 rgb(30 24 19 / .12), 0 10px 30px rgb(7 11 22 / .45)`. `overflow: hidden`, `isolation: isolate`. No `backdrop-filter` support → solid cream-100 (same look as the paper pills). Text on the glass: ink-900.

> **As built (M6, 2026-12-22):** the glass is for wide screens with a mouse only (≥ 1024px, `pointer: fine`). Phones, tablets and touch screens get a **solid** pill, `linear-gradient(rgb(214 210 201), rgb(180 175 167))`: the glass colours laid over night-900, no `backdrop-filter`. The turned board tile is smaller there (440 / 448px instead of 1400px); the squares fall in the same places.

**Running chessboard** — a layer behind the content (`z-index: -1`) covering the **left ~45%** of the pill. Inside it a large square (1400px, centred) **rotated 45°**, filled with `repeating-conic-gradient(rgb(30 24 19 / .85) 0 25%, transparent 0 50%)`, square side **14px** (12px below 768). It moves **north-east** (up and to the right on screen): `background-position: 0 0 → 0 -28px` on the rotated layer, **6s linear, infinite** (3s until 2026-12-23; for a while it rested after 9s, which looked frozen, so by the owner's choice it runs all the time, slower). Mask: `linear-gradient(90deg, #000 0 18%, rgb(0 0 0 / .55) 55%, transparent 100%)` — strong at the rounded left end, gone before the middle. Reduced motion or Motion switch off: the board stays, it just does not move. The browser pauses it in a hidden tab.

**Chips (keep text readable over the board)** — the logo and nav sit on their own small cream chips: `background: rgb(247 241 227 / .82)`, radius 999, `box-shadow: 0 0 0 1px rgb(30 24 19 / .12)`. Logo chip starts 58px in from the left edge so the board shows in the rounded end.

**Logo chip** — padding `3px 14px 3px 3px`, gap 10px. Cat avatar 38px circle (night-800 fill, Mero head art, amber eyes, 2px ink ring). Eyes closed while the hero cat sleeps, open after. Text "AK" Fraunces 700, 22px, tracking -0.01em. Hover: avatar `rotate(-6deg)` with spring 500ms. Link to top (`/`). `aria-label="Abhishek Kushwah, home"`.

**Nav chip** — Links: Work · How I work · About · Skills · Contact, 15px/600, padding `0 16px`, height 38px. One **highlight span** (**ink-900** fill, radius 999, height 38) sits behind the links. Link text over the highlight turns cream-100 (200ms).
- Hover: highlight `left` + `width` animate to the hovered link, **500ms spring** (`cubic-bezier(.3,1.5,.5,1)`).
- Mouse leaves the chip: highlight returns to the **current section** link (same easing). If no section is current (hero), highlight fades to 0 opacity.
- Focus-visible on a link: highlight moves there **and** the focus ring shows (§10.1) — the highlight alone is not enough contrast change against the pill to count as the only focus cue.
- `aria-current="true"` on the current section link.
- Reduced motion: highlight jumps (no overshoot), 0ms.

**Email** (inside the glass pill, no tilt) — contains the email in 15px/500 (Instrument Sans, `user-select: all`) and an **amber Copy button** inside (height 36, padding `0 16px`, amber pill with 2px ink border, no outer shadow of its own — it uses `inset 0 -3px 0 rgb(30 24 19 / .25)`).
- Click Copy: button text becomes **"Copied ✓"** in Kalam 18px for 2000ms, then back. Width animates (spring) so the change does not jump. A visually hidden live region says "Email copied".
- Clipboard fails: text becomes "Select & copy" and the email text is selected.

**Simple view** — text button "Simple view" with a 20px list icon. Links to `/` and forgets the remembered Study. The résumé is not in this pill: it is on `/`, in Contact, and in the mobile menu sheet.

**Header hide/show** — after 80px scrolled: scrolling down by ≥ 8px hides it (`translateY(calc(-100% - 24px))`, opacity 0, **700ms ease-settle**, opacity 500ms). Scrolling up shows it. Always shown when any element inside has focus and at the top of the page. Reduced motion: no slide, just a 150ms opacity change.

**Mobile header (< 768)** — the same glass pill (52px) with the running board in its left end (shorter: ~35% width): logo chip left; right side: **Menu** chip ("Menu", 40px). Menu opens a full-screen sheet (night-900, no grain since M6): large pills stacked (height 56px, 20px text, full width minus margins), in order Work, How I work, About, Skills, Contact, then the email pill with Copy, Quick view, Résumé. Close button top-right (44px). Sheet slides down 500ms settle; focus is trapped; Escape closes; focus returns to Menu.

### 5.2 Music popup (dropped 2026-12-14)

Abhishek decided the site has no music. There is no music button, popup, Spotify player, search or "now playing". The record player on the desk stays as a still drawing (§6.2). The old spec and the M6 mockups are archived outside the repo.

### 5.3 Paper labels (tech names, "Works well with")

Small cream pills used like stickers on paper: height 30px, padding `0 12px`, cream-50 fill, **1.5px ink border**, radius 999, Instrument Sans 600 14px, optional 16px logo-free icon (we use text, not brand logos). Resting tilt: alternate `-3deg`, `2deg`, `-1deg` (set by index). Shadow: `0 2px 0 rgb(30 24 19 / .9)` (thinner than pills). Optional tape: a 28×12px cream-300 rectangle at 55% opacity, rotated 8deg, overlapping the top edge. Not interactive unless they link; if they link, they get the full pill states.

**Amber word pills** in the statement: amber-400 fill, ink text in the sentence's own size and Fraunces weight, padding `0 .35em`, radius 999, 2px ink border, small 0.8em icon before the word (ear for listen, pencil for design, code brackets for build, an arrow-up-from-box for ship).

### 5.4 Handwritten notes with arrows

- Text: Kalam `--fs-hand` (margin notes) or `--fs-hand-l` (hero notes). Colour: cream-100 on night, ink-700 on paper; amber-400 allowed on night for one note per screen max.
- Arrow: hand-drawn SVG path, stroke 2px (same colour as the text), round caps, a slight curve (one quadratic bend), open "V" arrowhead 10px. Three pre-drawn arrow shapes (short curl, long swoop, hook) reused and mirrored, never generated straight lines.
- Notes rotate between -4deg and 3deg. Max width 18ch.
- Reveal: the arrow path draws in (stroke-dashoffset, 600ms ease-settle), then the text fades up 6px (300ms). Reduced motion: shown at once.
- Accessibility: if the note says something useful, it is real text (`<p>` or `<aside>`); the arrow is `aria-hidden`.

### 5.5 Sticky notes

Square 168px (desktop) / 140px (mobile). Fill `#F3D78A` (warm sticky-note yellow; ink text 12.3:1). Kalam 20px ink-900, padding 16px. Rotation -3deg…+3deg. Top 24px slightly darker band (adhesive, `rgb(201 128 58 / .12)`). Shadow: flat `4px 6px 0 rgb(7 11 22 / .35)` (a cast shadow on the desk, not a blur). Crossed out (How I Work "Think"): an amber-pencil line SVG (2.5px, amber-800, slight wobble) draws across in 400ms; note then dims to 55% opacity. Result number (Measure): amber-400 pill top-right with ink text, Fraunces 700 18px, pops in with spring.

### 5.6 Index cards (working principles)

Size 300×200 (desktop), full-width × auto (mobile). Fill cream-50, one red margin line `rgb(163 58 42 / .5)` 1px at 32px from the left, faint blue ruled lines `rgb(44 76 140 / .12)` every 28px. Title Fraunces 600 20px, body Instrument Sans 16px ink-700, a tiny line drawing (48px, ink 2px strokes) top-right. Border 1px cream-300; shadow `0 3px 0 rgb(30 24 19 / .8)`. Tilt ±1.5deg. Hover (if linking): straightens + lifts 3px (spring).

### 5.7 Flashcards (skills)

Size 280×180 desktop, 100% × 200 mobile. Stack shows the top card plus two edges peeking (offsets 6px / 12px, rotated ±2deg).
- **Front** (cream-50): skill name Fraunces 600 `--fs-h2` ink-900; level badge top-right = mono pill "C1" (ink-900 fill, cream text, height 26px); level word under the name ("Fluent") Instrument Sans 16px ink-500; a 6-step level bar (A1 A2 B1 B2 C1 C2, + Native = all filled amber with an ink border) at the bottom: 6 squares 14px, filled = amber-400 with 1.5px ink border, empty = cream-200 with ink-400 border.
- **Back** (cream-100 with faint grid `rgb(30 24 19 / .06)` 16px): "Proof" mono label, then list of projects as links (mark-idea blue, underlined) each with its chess figurine icon 18px.
- Button: `<button aria-pressed>`; label "React, Fluent C1. Show projects". Flip: `rotateY(180deg)` 600ms ease-settle with perspective 1200px; the card lifts 8px at the midpoint. Reduced motion: crossfade 150ms.
- States: hover lifts 4px + shadow `0 6px 0 ink`; focus ring; pressed sinks 2px.
- **Connection threads**: on hover/focus/tap, amber-400 1.5px threads (slight sag curve) draw from the card's edge to small **piece tokens** pinned on the cork board (desktop) or listed under the card (mobile). Thread draw 500ms ease-settle, staggered 80ms. Each end gets a mono pill label (ink fill, cream text, 12px) with the project name. Reduced motion: threads appear instantly.

> **As built (M5, 2026-12-14, after review rounds 1–2):** **20 cards = four shingled decks, one per group** (Languages · Frontend & design · AI & vision · Backend & tools), 2 × 2 on the cork, the middle column between them holding the four project tokens (centred on the board's middle, the gap between the two rows of decks) and a pencilled paper note "Levels pencilled in, still to confirm" (foot; it stands on the board's bottom padding and grows upwards, so its 13px type floor cannot push it off a small board such as 1024 × 640). **The language streak was dropped (2026-12-14):** the yellow "Language streak" sticky note that stood at the head of the middle column (and in the empty grid cells after the last group in the stack) is gone, and so is the live streak planned for milestone 7; it is not coming back. **Why shingled:** like an index-card file, the top card is whole at the front and **every other card shows a 24-unit strip above it with its name and badge**, so all 20 skill names are on the board at once (the first build's pager showed 4 of 20). The strips keep group order; the card brought to the top leaves its strip and the others close up. **Strips are the controls:** in camera each deck is a vertical `role="toolbar"` (labelled by its `h3`), **one tab stop** (the top card, or the card last focused); Up/Left and Down/Right move along the deck as it shows (wrapping), Home/End go to the first strip / the top card; Enter or Space on a strip brings that card to the top (focus stays on it; a polite live region says "SQL is on top of Languages"), on the top card it turns it over. A strip button is named "Python, Upper intermediate B2. Bring to top" and covers only the strip; a focused strip rises 3 units with its 2px ink ring and its tab turns amber-300 (the site's 2 + 3px double ring would cover the name on a strip ~18px tall at 1024); a click on a strip does the same. Bringing a card up: every card slides to its new slot (480ms `cubic-bezier(.33,0,.2,1)`), the chosen one drawn up 30 units and tilted 2° on the way (no sideways swing off the board); the card put back is turned face up, and the card brought up always arrives front up. Hover on a strip lifts it 3 units. **Board geometry** (`lib/room/cork.ts`): card 248 × 124 cu, strip 24, deck = label 48 + strips + card (a 6-card deck 292), decks of a row stand on one line (their top cards line up; a shorter deck's label sits lower), middle column 152 (token centres span y 120–540 cu, mirrored about the board's middle, ≤ 100 cu apart: four tokens at 180/280/380/480), board 696 × 660 cu; the drawn `CORK` is 560 × 531 world units (x 910, bottom y 344, frame 16), `CEIL` 360. The HTML board is **seated** on it (`CORK_SEAT`, its CSS width sets the zoom: 1 cu ≈ 1.1px at 1440, 0.77px at 1024); the board element itself never moves (RoomMotion measures it); its children slide up 40 cu, are solid at `--in` ≥ 0.4 and take clicks from 40% opacity (`data-board-empty`). At 1024 the strips are ~19px tall with 12.5px names (a fine pointer only: camera needs `pointer: fine`; touch gets the grid). **Card front:** name (Fraunces 600, sized to fit one line: `min(24cu, 300cu / letters)`), ink badge (`N` for Native), level word (a faint amber **wavy underline** marks a level still to confirm, instead of 20 "to confirm" notes; the board note says it once and each card button is described by "Level still to confirm."), the 6-square bar 10 cu under it, then a foot with **one 18px figurine per linked project** + "2 projects" (or "no project yet"), dog-ear corner. Strip: name 14 cu (≥ 12.5px, Fraunces SOFT 0 / WONK 0 / opsz 24) + a small badge. **Back:** "PROOF · React", one row per project (figurine; title as a mark-idea link to `/work/<slug>`, or plain text for a "Coming soon" project; "Rook · 1–0 shipped" in mono), Kalam "No project on the board uses it yet." when empty, "↺ turn back". In camera a link's target is its words + 6px, so a click on the card's blank paper turns it back; on touch the whole row (≥ 44px) is the link. **Flip:** `rotateY` 520ms `cubic-bezier(.45,.05,.25,1)` (edge-on at the middle), lift 8px peaking at the middle. **Threads:** one card at a time (pointed at > focused > last turned over, top cards only), from the card edge facing the middle; each runs down the gap beside its deck and bows into **the side of the token that faces the deck**, ending on its rim (control point 12 cu into the gap), so it never crosses another token; ink-cased amber, drawn 500ms, 80ms stagger. Tokens sit above threads; linked: amber ring + ink label; the rest **dim without opacity** (cream-200 disc and label, ink-500 text 5.3:1, `saturate(.5)`). The pin is a round amber head on top of the disc with a small ink cast shadow. **Stack** (phones, tablets, touch, short windows): a CSS cork board in a wooden frame; under 600px one **landscape card per row** (112px, 2 proof rows → 128px; name ~22px + badge, then level word with the bar beside it, then the figurines), 2 columns of 128px cards from 600px, and from 1024 (reduced motion, touch laptops) **4 columns across the board**, each group's label over its own rows (140px cards); a group's last row simply ends, like any other group's. Cards turn in place; no decks, no threads (the card's back is the list). **Reduced:** the stack layout; a card crossfades in 150ms. **No JS:** a `noscript` style shows every card's front with its proof under it (no dead buttons), the stack grid at every size, and the lede says "Each card lists the projects that prove it." instead of "Turn a card over…". **Modes:** turned cards and each deck's top card survive a mode switch; entering camera a deck shows the card holding focus, else the one last turned over, and RoomMotion settles the camera on the scene holding focus. **Focus:** a focused card is blurred when the board has been faded for 300ms (the camera moved on), focus has been on the board for at least 1.5 s and the camera is not moving, and until then a press on a card of a faded board (Enter / Space; a faded scene takes no clicks) does nothing once focus has been there 1.5 s (a card just focused, the camera gliding in, still turns), so a card nobody can see is never turned; the blur check runs when the board fades, when focus lands on a board that is already faded, and when camera mode starts with focus on the board (that focus counts from then). A glide is not stopped by the keys a toolbar uses (Home/End/Space on a deck in camera, like the bookshelf) or by plain Up/Down on a card in a deck toolbar; any other scroll key stops it. In stack/reduced the decks are plain groups, so Space on a card there stops a hash-link glide (the card still turns; a button does not scroll). Back from a case study puts focus back on the proof link that was followed (or its card), only when the room is shown again on the history entry the link was followed from (Navigation API entry key; elsewhere a traversal within 3 s). The drawn frame's lamp-side rim light runs on the frame's outer edge (inside its ink line), not 4 units outside it. **/quick** keeps its plain list; its level bar's empty squares are now mist-500 (night-600 was ~1.6:1 on the panel; mist-500 ~3.6:1). Not done: threads on phones.

### 5.8 Chessboard

- Board: 8×8, size `min(560px, 100vw - 16px)` on mobile/tablet; 600px at 1440 inside the camera scene. Squares: light `--c-square-light`, dark `--c-square-dark`. Board frame: 14px walnut border (wood-700) with a 1px cream-300 inner line and a flat cast shadow. Coordinates (a–h, 1–8) in Plex Mono 11px inside the corner of the edge squares, colour per §2.2.
- On mobile each square is ≥ 44px (359/8 = 44.9px at 375).
- **Pieces**: our own SVG set (flat, ink outline 2px, cream or walnut fill + one amber-600 accent highlight on the lamp side). Projects are **one colour** (cream "white" pieces with ink outlines); empty "opponent" pieces are not used (blocking comes from our own pieces). Piece size 78% of the square.
- **Piece states**

| State | Look |
|---|---|
| default | piece at rest; Queen has a tiny 2px amber crown tip glow |
| hover / first tap | piece lifts 6px with spring, square gets an inner 3px amber-400 ring; legal moves appear; label pill (cream, ink border, 14px name + mono role "QUEEN · FLAGSHIP") floats above the piece |
| legal-move square (empty) | centred dot 26% of square: amber-400 fill + 1.5px ink-900 ring (works on both square colours, §2.2) |
| legal-move square (blocked edge) | not shown — blocking follows real chess rules |
| focus-visible (keyboard) | focus ring on the square (§10.1) drawn inset so it does not overlap neighbours |
| selected (moving) | piece slides to target square on a slight arc (lift 12px), 450ms ease-settle |
| disabled (no case study yet) | piece at 60% opacity, label "Coming soon", not clickable |

- Legal moves appear with a 30ms stagger per square outward from the piece (scale 0.6 → 1, spring 300ms). Reduced motion: all at once, no scale.
- Keyboard: ARIA grid; Tab enters the board on the Queen's square; arrow keys move between squares; Enter/Space on a piece = show moves (first) / open (second); Escape clears. Screen reader label: "Queen: Pixel Sentinel, flagship full-stack project. Square d1."
- Mobile: first tap = moves + label + an **"Open case study"** amber pill under the board; second tap or the button opens it.
- **Scoresheet** (next to the board on desktop, below on mobile): cream paper 240px wide (196px in camera), ruled mono table: "RAPID 1137" (Fraunces 700 28px number), then a Kalam line with the rapid games count ("4,862 rapid games so far."), live state chip (§5.17). Only Rapid is shown (no other mode, no opponent or last-game line). The "MY CHESS · CHESS.COM" head never leaves a dangling dot when it wraps.

> **Plain words (2026-12-22, branch `plain-labels`):** the board and pieces stay as pictures, but nothing a visitor reads or hears uses chess terms. The label pill shows the title + a plain role ("FLAGSHIP PROJECT · OPEN CASE STUDY"; `PIECE_INFO[].tag`), the list rows a one-word role (`short`: Flagship, Core, Systems, Design, Experiment, Small tool) and the status chip. Screen-reader name of a piece (`boardLabel`): "Visual CI: flagship project, shipped. Read the case study" (no piece name, no square). The grid is "Project board"; empty squares are "Empty square" ("Empty square. Press Enter to open Visual CI." when it is a dot); selecting a piece says "…. Press Enter again to open it, or Escape to cancel." (no move count). Hint: "Hover a piece to see its project. Click to open its case study." The lede: "Every project has a story. Each piece on the board is one project. Pick one to read about it." The scoresheet head is "My chess" (it is about my real chess hobby, so "Rapid" and "games" stay there as facts). The table and keyboard notes above describe the original chess wording.

### 5.9 Chess-book case-study page (`/work/[slug]`)

> **Plain words (2026-12-22, branch `plain-labels`), these win over the list below:** running header "THE MIDNIGHT STUDY · CASE STUDIES" + page number; title block: mono caps "CASE STUDY" → title → meta row: year · status chip · plain role ("Flagship project"). **No opening subtitle** (the flip veil in `components/chess/flip.ts` copies this block and must match it exactly). Status chip: one word, Instrument Sans 600 14px: "Shipped" / "In progress" / "Archived" (same three colours; `RESULT_WORDS`; the stored "1-0" etc. stay internal). Summary box: Role / Stack / **Status** / Links. Steps: heading "STEP 1" (small mono caps) + title; **no annotation marks** (the content's `mark` is still checked, so a "?" step still needs its lesson box, but it is never shown). Lesson box label "WHAT I LEARNED". "Final position" → **"Results"**; "What I'd play differently" → **"What I'd do differently"**. Board pictures are decoration (`aria-hidden`); their captions (which start "Step n:") are read as normal text, with no "Diagram n." prefix in the book. Footer: "← Back to projects" and "Next project →". Page title "<Project> · Case study"; share title adds the status. Share image: "CASE STUDY" + page number, title, the summary's first sentence, piece picture + plain role + status chip, year.

> **As built (M3, 2026-12-10):** prose is **one column** on desktop (the pinned diagram column leaves too little room for two). One sticky diagram rail swaps diagrams per move (160ms crossfade). Book diagrams show the move as an ink **arrow from→to** plus an amber ring on the target; the legal-move dot cloud is kept only for `/quick`. The board in the Projects scene stands on the side table (no second drawn board).

Background: night-900 with the lamp glow at top-left (40% strength). The book: cream-100 pages, `--max-book: 1120px`, two pages on desktop with a 2px darker gutter (cream-200 → cream-300 gradient 24px wide) and the page stack visible as 3 hairlines at the bottom edge. Page padding 64px (desktop), 24px (mobile). Grain overlay on paper at 5%.

Top to bottom:
1. **Running header** (mono 12px caps, ink-500): "THE MIDNIGHT STUDY · ANNOTATED GAMES" left, page number right. Hairline under it.
2. **Title block**: mono caps "GAME 3" → title Fraunces 600 `--fs-book-title` ("Pixel Sentinel") → subtitle Fraunces 400 italic `--fs-h3` ink-500 ("The Sicilian Defence") → meta row: year · **result chip**.
3. **Result chip**: pill, height 28, Fraunces 700 16px: `1–0 shipped` (mark-good fill, cream text), `½–½ paused` (cream-200 fill, ink text, ink border), `0–1 archived` (mark-bad fill, cream text). The word after the score is always present: colour never carries meaning alone.
4. **Summary box** (first, for people in a hurry): full-width box with 2px ink border, radius 4px (square-ish, like a printed box), cream-50 fill. Asymmetric grid (§4.3): left = "In short" + 2–3 plain sentences; right = definition list (Role / Stack / Result / Links). Links as pills. No chess words in this box.
5. **Moves**: numbered sections. Heading pattern: mono number "12." + Fraunces 600 `--fs-h2` heading + **annotation mark** right after the heading text: Fraunces 700, same size, colour by mark, and a visually hidden word for screen readers:

| Mark | Colour | Screen reader text |
|---|---|---|
| `!!` | mark-good | "brilliant move" |
| `!` | mark-good | "good move" |
| `!?` | mark-idea | "interesting move" |
| `?!` | mark-bad | "dubious move" |
| `?` | mark-bad | "mistake" |

   Body in Newsreader `--fs-book-body`, two columns on desktop (`column-count: 2; column-gap: 48px; column-rule: 1px solid rgb(30 24 19 / .15)`) **only for prose blocks**; headings, figures and Lesson boxes span both columns.
6. **Lesson box** (after every `?` and `?!`): left 4px bar in mark-bad, cream-50 fill, label "LESSON" mono caps amber-800, body Newsreader italic. 
7. **Pinned diagram** (desktop ≥ 1024): the layout becomes `minmax(0,1fr) 420px`; the right column is `position: sticky; top: 96px`. It swaps diagram per move: outgoing fades + slides up 12px, incoming from below, 400ms settle. Mobile: the diagram sits above its move.
8. **Diagram treatment** (one style for all images): framed like a chess-book diagram: 2px ink border, 8px cream-50 mat, 1px inner ink line. Screenshots get the **print treatment**: `filter: sepia(.18) saturate(.85) contrast(1.02)` plus a 6% multiply grain. Caption below: "Diagram 2." in Fraunces 600 italic + caption in Newsreader italic 15px ink-500.
9. **Self-building architecture diagram**: nodes are paper pills (cream-50, ink border, mono 13px label), connectors are 1.5px ink lines with small amber-600 dots at junctions. Builds node by node as you scroll (each node: scale .9→1 spring; each line draws 400ms). Static and complete under reduced motion and on `/quick`.
10. **Margin notes**: Kalam, ink-700, in the outer margin (desktop: hanging 200px outside the text column, page widens to allow it); mobile: inline, indented, with a short arrow.
11. **Typeset reveal** for headings: characters appear one by one (18ms per char, capped at 600ms total per heading) with a 2px amber-600 caret that blinks twice then disappears. Runs once per heading. Off under reduced motion. Never applied to body text.
12. **Final position**: heading "Final position" + grid of sticky-note-style cards (cream-50, not yellow, to stay in the book): each shows the original request (Newsreader italic) and its **result number** (Fraunces 700 `--fs-h2`, mark-good) e.g. "0 in 3 months". Then "What I'd play differently" (short list). Then Mero "tada" pose (120px) at the bottom-right corner of the page.
13. **Footer of page**: "← Back to the board" (pill) left, "Next game →" (amber pill) right.

### 5.10 Book spines and the bookshelf

- Shelf: wood-700 boards (24px thick, lit top edge wood-500), 3 shelves on desktop. Books stand upright, height 220–260px, width 36–64px, some leaning (rotate 4–8deg) at the ends of a row.
- Spine: flat colour (spine tokens, cream-200, night-700), ink outline 2px, title vertical (`writing-mode: vertical-rl`) Fraunces 600 16px with `"SOFT" 0`, small mono number at the bottom. Two thin gold-ish bands (amber-600 at 70%, 2px) near top and bottom.
- States: hover/focus → slides out 18px toward you (translateY(-14px) + slight scale 1.03), spring 500ms, plus focus ring. Pressed → sinks 2px. Open: Flip from spine to an open book centred over the scene (700ms settle), then page flip (800ms, `rotateY` on the right page with a moving shadow gradient). Escape closes and the book returns to its slot; focus back on the spine.
- **Currently Reading** book: same spine, but a soft lamp glow around it (`box-shadow: 0 0 0 2px var(--c-amber-400), 0 0 28px 4px rgb(242 184 75 / .35)`), a tiny bookmark ribbon (amber) hanging out. Opens to: cover (Open Library, framed per diagram rules), title, author, a progress line (thin ink line with an amber-400 fill and "p. 214 of 380" in mono).
- **Origins** book opens on the engraving portrait (left page), story text (right page).
> **As built (M4, 2026-12-10):** the drawn bookshelf keeps its 4 rows, but the **top compartment is now the tall one (200 units)** and holds the **real books**: an HTML row of spines (a `role="toolbar"`, one tab stop, Left/Right/Home/End rove and wrap, modifier keys left to the browser) that RoomMotion **seats on the top board** (`SHELF_SEAT`, like the board on the side table), so 1 book unit = 1 world unit and the row's CSS width sets the zoom (≈1.3 at 1440, spines ≈ 215–240px tall). The three rows below are drawn books; the plant moved to the left of the crown so the Steel Ball Run note has wall to sit on. Order: the four chapters (frontmatter `short` gives the spine lettering, e.g. "On design"), **Now reading** (mark-good green with cream lettering, a table pair, plus the amber glow and ribbon; the glow breathes slowly, off under reduced motion), Steel Ball Run (thin, 22 × 180 units so "STEEL BALL RUN · 1" fits), then a drawn knight bookend on two lying books. The SBR note is a **Kalam note on a cream paper slip** (ink on cream-50, a table pair), not cream text on night/wood, so it reads over art and over the wooden case alike; it shows on hover/focus/tap, and it is the button's description (`aria-describedby`). Each book is a **native modal `<dialog>`** rendered on the server with its MDX (name = the chapter title; focus starts on the scrollable text region; Tab wraps inside; Escape, the Close pill or a click on the dim room close it and focus returns to the spine; the spine's slot stays empty while the book is out). **History:** opening pushes one same-URL entry, so Back closes the book and Forward reopens it; closing any other way steps back over that entry. **Camera:** the closed book (a 3D box: spine face + cover) leaves the spine's exact spot turning from spine to cover (700ms settle), then the cover opens like a page (800ms) with a moving shadow on the page beneath, and fades as it lands; close reverses in ~560ms. The open book is a two-page spread in the cover's colour (chapter title page left: kicker, title, summary and an engraved outline roman numeral; Origins: the engraving portrait in a double oval frame instead; text page right with a running head, drop cap and folios). Currently reading: a placeholder cover framed with the diagram rules, title, author, the progress line and "p. 214 of 380". **Stack:** a CSS wooden case, 2 rows on phones (chapters + Now reading / SBR + bookend), 1 row from 768; a book opens as a full-screen sheet (320ms rise), one column. **Reduced:** the same, instant. **No JS:** spines carry `command="show-modal"` (invoker commands), so books still open and close natively; "All chapters on one page" links to `/quick#q-about`, which also lists Currently reading. Not done: the real cover and live reading data (milestone 7); pagination for long chapters (the text page scrolls instead).

> **After the M4 review (2026-12-11):** *Landing:* the right half of the spread shows as the cover lifts and the whole spread appears at once when the cover is past upright (its opaque inside face hides the left page), then the lid fades only over the last 14% of the turn, so the room never shows through a half-drawn page. *Focus in an open book:* the text region gets a 3px amber-600 margin mark (inset, left) instead of a box round the page; a transparent outline keeps it visible in forced colours. *Now reading* keeps only a soft lamp glow (no hard amber ring), so it never looks focused. *Long chapters:* while the text page has more below, it fades out over its last 56px and the folio reads "4 · continued ↓" (real pagination still out of scope). *SBR note:* a 210px slip above the spine, leaning left, at every width (it covered the bookend on phones); its hit area is 44px+ from the border box; on touch it shows on tap only (the hover rule is behind `(hover: hover)`). *Sheet (stack):* from 600px wide the pages are one centred column (≤600px text, padding 20–56px, summary 34ch); the text scrolls up under a cream fade below the Close pill; the sheet is as wide as the dialog (not 100vw, which ran under a classic scrollbar). *Progress* is one track (1.5px ink outline, 8px, round) with the amber fill inside; the reading book's right page no longer repeats "Currently reading" as a kicker; chapter summaries are balanced; the outline numeral is larger (120–260px) and sits at the foot of the title page, just above the folio. *Backdrop:* night at 90% (a 2px backdrop blur was tried and dropped: it halved the frame rate of the flight), so the panel text does not read beside the book. *Hand-offs (all scenes, camera):* a panel fades within the first quarter screen of the camera leaving it, and the next panel (and its scrim) comes up only once the camera is ~70% of the way there, and takes no clicks until then; How I work's four cards (which scroll on while the camera already turns to About) fade as they near the top of the screen instead of lying over the shelf's crown. *Robustness:* a double click on a spine opens the book once (a backdrop click only counts if it is a whole click on the backdrop, and not within 450ms of opening); Back then Forward during the close reopens the book; a change of mode or window size while a book is open puts the visitor back at the shelf when it closes (after the browser's own scroll restore); a resize in camera mode keeps the scene and progress; a mode switch ends the running open/close animations at once; a late close event (Strict Mode re-run) is ignored. /quick: the About heading matches the room ("Chapters of a story."), chapter text 52ch, "p. 214 of 380" never wraps.

> **After the M4 code review and retest (2026-12-13):** *Clicks follow what you see:* in camera mode a scene's controls take clicks only while its panel reads as visible (`data-faded` = `--in × (1 − --out) < 0.4`); the sticky `.scene__hold` wrappers never take clicks themselves (only their children do), so a later scene arriving can no longer block the shelf; the hero copy stops taking clicks once it has faded (`data-copy-gone`), and so do the How I work pills and screen (`data-gone` once `max(--exit, --out × 4) > 0.6`). *Flight:* the Close pill fades in as the book lands (by FLY + 300ms) instead of at the end, and Tab during the flight finishes it at once, so focus never sits on an invisible control. A book opened from history (Forward) leaves its slot empty like a clicked one, so its flight home lands in a gap. Back then Forward while a book flies home opens it again, whichever way it was closed. *Touch:* the spine hover lift is `(hover: hover)` only, so a tap never leaves a book raised (keyboard focus still lifts it). *Phones/tablets (< 960px):* the open book is one full-screen sheet that scrolls itself, so it has no "continued ↓" cue and no backdrop to click (by design). *Reduced motion:* closing is instant and its own history step lands within a frame, so a Back pressed after that is an ordinary Back to the page before. *Content:* About slugs `reading`, `sbr`, `title` and anything ending in `-title` are reserved (the build rejects them; they would collide with the shelf's own ids).

- **Steel Ball Run, Vol. 1 spine (homage)**: a **thin** spine (28px), fill spine-sbr `#C49A52`, lettering ink-900 in Plex Mono 500 caps 11px: "STEEL BALL RUN · 1". Our own drawn details only: a small horseshoe outline near the top, a tiny circle with a single spiral line (a "steel ball") near the bottom. No logo, no character, no official cover type. Hover/focus: Kalam note (on night, cream-100) "Favourite read. Still thinking about the ending." with a hook arrow. It is a button with `aria-label="Steel Ball Run, Volume 1. Favourite read."`; it does not open a chapter.

### 5.11 Contact

Built in step 8 (2026-12-20). Architecture: `design/m8/ARCHITECTURE.md`. Code: `components/room/ContactScene.tsx`, `components/contact/*`, `lib/contact/*`, `app/styles/contact.css`.

- Scene: the window sill with the envelope; **no place-cat** (Mero on the sill was built in step 8, then dropped by the owner: she did not sit with the room's light and scale; §8.4). Heading "Let’s talk." (was "Your move."; plain words since 2026-12-22) (Fraunces 400 like the other scene titles, the scene title size, cream-100, single tone), one line of text, then the pill and the links. Camera: panel on the right; Contact is the last scene, so its panel scrolls as normal content (a tall open form still reaches Send on a 640px-high window). The panel is pinned to the top (`clamp(96px, 20vh, 280px)` down), not centred, so opening the letter or sending only grows it downward; the section is just tall enough to reach the camera's landing point, and at the page end the panel stops 96px above the footer. Opening and sending bring the card's top to 24px under the header if it was above it (focus without the browser's own scroll). Stack / reduced: text, pill, card and links, then the sill vignette (crop `[1830, 600, 400, 360]`), no cat, lined up with the card (same left inset, at most 560px wide). Camera: the shot keeps the hero cat at the keyboard wholly out of frame at every camera size, so no cat peeks in at an edge.
- Main amber pill: "Offer a draw (let's collaborate)", 56px tall, 28px inset, 16px label (as the hero CTA). It is the `<summary>` of a native `<details>`, so the form opens in place with or without JS; focus goes to Name when it opens (JS). Open, it turns ink-outline (cream, like "Write another") with a 16px chevron that turns 180° (200ms, instant under reduced motion), so "Send it" is the one amber action on the card. Sent: the pill is hidden; "Write another" on the note is the way on (a toggle there would only fold the confirmation away).
- Plain list below: email (mailto) + Copy, GitHub, LinkedIn, LeetCode (the handle; the row label names the site; a handle and its ↗ never split), Résumé ("Résumé · PDF · 8 KB", the size read from `/public` at build; the row is hidden while `site.resumeUrl` is null). When the list is under 400px wide (the camera panel at 1024, phones) each label sits above its value; under 340px Copy moves up to the label's line so the address keeps the full width.
- **Form** (opens in place, on a cream letter-paper card, max 560px): cream-50 paper with the index-card margin line and faint blue rules (§5.6; only a hint, 5% ink, under the form, whose labels and errors are not on the 28px pitch; the note keeps 12%), the paper grain (§5.16), a -0.4deg tilt, a handwritten "Dear Abhishek," (Kalam 22px ink-700, decorative). Fields Name, Email, Message; labels above (14px/600 ink-900). Name and Email share a row when the card is ≥ 31rem wide (container query), else they stack.

| Field state | Style |
|---|---|
| default | height 48 (message min-height 160), cream-50 fill, 2px ink-900 border, radius 12px, 16px text |
| hover | border ink-700, fill white-cream `#FBF6EA` |
| focus-visible | focus ring (§10.1); border stays ink |
| filled | as default |
| error | border mark-bad 2px + 1px inner mark-bad (`box-shadow: inset 0 0 0 1px`), message below in mark-bad 14px with a small "!" icon, `aria-invalid="true"`, `aria-describedby`; the cat does not change (the error text carries the meaning; no fume, step 9) |
| sending (read-only) | fill cream-200, text ink-500 (`readOnly`, not `disabled`, so focus stays put) |

- Messages: name "Please tell me your name." · email "That email doesn't look right. Check for a typo?" · message "A few more words, please (at least 10 characters)." · too long "Keep it under 4,000 characters." The hint "(at least 10 characters)" sits in the Message label and in its `aria-describedby`.
- Submit: amber pill "Send it". Sending: label "Sending" + three dots in Kalam that pulse (static under reduced motion); `aria-disabled`, a second click is ignored; a `role=status` says "Sending…". With JS the fields are checked first and nothing is sent while one is wrong (focus to the first wrong field).
- Success: the card turns over (rotateY, 600ms ease-settle; a 150ms fade under reduced motion) to a note "Sent. It’s on its way to my inbox." (a deliberate break after "Sent.", the rest balanced) with "Write another" (a real link, `/?write#contact`, so it also gives a fresh form without JS); focus moves to the note. That flip and the note are the whole reaction: no cat reacts and there is no feedback sticker. Without a Resend key (local, previews) a dashed mono note says nothing was emailed.
- Errors: too many sends → "That's a lot of letters at once. Try again in a few minutes, or email me directly: <email>"; anything else (no key in production, Resend down, the action throwing) → "That didn't go through. Email me directly: <email>" with a mailto link and Copy. What was typed is kept; when the action throws, the fallback card's "Try again" reopens the form with the typed text.
- Honeypot field is visually hidden (off screen, not `display:none`) **and** `aria-hidden`, `tabindex=-1`, with no label and a meaningless name (`hp_x91`, `autocomplete="one-time-code"`) so autofill leaves it empty; a hit is dropped quietly. Plus a 3s time-to-fill check (open → submit): a fast message is still delivered, with a `[maybe spam] ` subject, never dropped. Rate limit: a Vercel WAF rule (5 POSTs / 10 min / IP) and a small in-memory limiter. Email: Resend REST API via `fetch` (text only, the visitor as reply-to).
- `/`: the same form inside a paper letter, plain words ("Send a message", "Send message", "Sent. Thanks, I'll reply soon."); its contact rows show handles, not URLs.

### 5.12 "To be continued ⟵"

Bottom-left corner of the final screen, 24px from the edges. Our own drawing: a long left-pointing arrow shape (220×56px desktop, 168×44 mobile) — cream-100 fill, 2px ink border, a hard `0 4px 0` ink shadow, a hand-cut slightly uneven outline. Text inside in Kalam 700 20px ink-900: "To be continued". Appears only when the visitor reaches the true bottom: slides in from the left 32px + fade, 700ms settle, once. Reduced motion: present, no slide. `aria-hidden="true"` (it is a joke, not content). No sound ever.

### 5.13 The plain home page `/`

> **Rebuilt 2026-12-22 (branch `new-home`).** The full spec is `design/plain/SPEC.md` (mockup: `design/plain/index.html`, header switch: `switch.html`). It replaced the old plain list; `/quick` is a permanent redirect to `/`.

The calm hallway outside the Study: the same night, paper and ink, but nothing rides on scroll. Each section is one object: **project cards** (real screenshots, or a drawn plate with real facts), **one cream sheet** for How I work, **one flow of skills** (dots, strongest first), **an open book** for About, **a letter** for Contact. The header is the glass pill, always visible, with the switch "Simple view" | "Midnight Study". The first screen has the only two amber fills there: Résumé and the arrow on the door to the Study.

- Code: `app/page.tsx`, `components/home/`, `app/styles/home.css`, `lib/home/`. Only the menu, the section links, Copy and the contact form run client code.
- The door picture is drawn from the room by `tools/render-door.cjs`; `lib/home/door.ts` says which part of the room it shows.
- Ids start with `q-` (`q-work`, `q-project-<slug>`, …), because the Study can stay mounted beside this page.

> **Plain-language rule:** `/` is for people in a hurry who may not be technical. No chess terms, no CEFR levels, no Chess.com card; "chess" appears only in BoardScan's own description. Projects use the frontmatter fields `plain`, `line`, and `cover` or `plate`; the steps use `plainWord` / `plainText`; skill levels are Expert, Advanced, Confident, Comfortable, Learning.

> **Site-wide since 2026-12-22 (branch `plain-labels`):** the no-chess-words rule now covers the whole site, not only `/`: the room and the case studies keep the board and pieces as pictures, but labels, headings, aria text and share images use plain words (§5.8, §5.9). The only chess words left on purpose are facts: the Chess.com card (my real hobby) and BoardScan's own description (an app that reads a real chessboard).

### 5.14 How I Work stepper

Five pills in a row along the monitor stand: "Listen · Preparation" etc. Pill: 44px tall, plain word 15px/600 + chess phase in italic Fraunces 14px ink-500. Connectors between pills: 24px dashed line (cream-300 at 60%). Active step: amber-400 fill, `rotate(-3deg)`, spring 500ms. Done steps: cream-100 with a small ink check. Upcoming: cream-100 at 70% opacity (text stays ink-900 at full contrast; only the fill/border fade). Works as a tablist (`role="tablist"`, arrow keys, Enter); clicking scrolls to that step's position.

> **As built (M3b, 2026-12-10, after review rounds 1–2):** phases are Listen · Preparation, Think · Opening, Design & Code · Middlegame, Ship · Endgame, Measure · Analysis. Each pill starts with a 26px number circle that becomes an ink check (amber fill) when done, so pills never change width. Upcoming pills are "pencilled in": a dark night fill (82%, they can sit over the lit room art), a 2px dashed cream-300 border, no shadow, cream-200 word, mist-300 phase, cream-300 number ring (replaces the 70% cream fill above). Every state shows the focus ring. Manual activation (arrows/Home/End move focus, Enter/Space/click pick); those keys never stop a tab's glide. The pill row starts at the panel's left edge. Camera: the section is 6 screens, 5 pinned steps + 1 for the four index cards; the HTML screen is seated on the drawn monitor (like the board on the side table) and the notes are stuck around it (120–156px, 112px below 1200px wide; 168px does not fit around the monitor). As the hold unpins, the pills fade out within 15% of a screen (they scroll over the monitor) and the screen with its notes within 35%; each stops taking clicks when mostly gone. Think: the pencil line crosses the note's words at a slant. Measure: the numbers on the screen appear, and solid amber threads (with an ink outline) run from each result pill to its number, routed round the screenshots, not dotted. Reduced: the same tabs with one static monitor; the pills show the word only (the phase is read out and shown in the panel); wide screens put the monitor beside the text from the top, phones put it above the step text. Stack: five static frames; the result pill is centred over its note. No JS: the stacked frames in every layout. A mode switch keeps the step. Dropped in step 9: no "tada" on Ship; How I Work has no place-cat, the hero cat stays at the keyboard under the monitor (§8.4).

### 5.15 Hello cycle

Above the hero headline: a mono caps label "SAYING" then the greeting in Fraunces 500 italic `--fs-h2`, amber-400. Each greeting stays 2200ms, then is typeset out/in (same caret reveal, 30ms/char). The element has `aria-live="off"` and a static `aria-label="Hello"`; the cycle is decorative. Reduced motion: shows the first greeting only. Order (Abhishek's languages, decided 2026-12-06): **こんにちは (Japanese) → नमस्ते (Hindi) → Bonjour (French) → Hallo (Dutch) → Hello (English)**, then loop. Only these five; no other languages.

### 5.16 Statement sentence

Text (decided 2026-12-06): "I **listen** first, **design** what you need, **build** it end to end with [React] [Next.js] [Postgres], and **ship** it to real people." Bold words = amber pills (listen, design, build, ship); bracketed = paper labels.

Centred on the desk paper (the one centred block). Fraunces 500 `--fs-display-m`, max 22ch per line on desktop. The sentence sits **on paper**, so unfilled words are ink-400 (3.90:1, allowed because the text is ≥ 28px) and filled words are ink-900. (If it is ever placed on night instead: mist-500 → cream-100.) Fill is scrubbed word by word with scroll (ScrollTrigger scrub 0.5). Amber word pills pop (scale .8 → 1, spring) when their word fills. Paper labels for tech names drop in with a 2deg settle. Reduced motion: all words ink-900, pills and labels static.

### 5.17 Live-data widget states (scoresheet, currently reading)

Every widget shows one of four states. A tiny status chip (mono 11px caps) sits in its corner:

| State | Content | Chip |
|---|---|---|
| loading | skeleton bars (cream-200 on paper, night-700 on night) in the exact final size; no layout shift | none |
| live | real value | green dot 6px (mark-good on paper / mark-good-night on night) + "LIVE" |
| stale | last good value from DB | hollow ink-500 dot + "LAST SEEN 3H AGO" |
| empty | designed copy in Kalam, neutral and true both when nothing was ever fetched and when a fetch failed: scoresheet rating "—" and "Off the board for now. Probably reading." | none |

Never show an error message in a widget. Numbers use `tabular-nums` so they do not jump. Stale needs a stored last good value: in production that is the Supabase `live_snapshot` row (lib/db/snapshot-store.ts); without a database only a per-process memory copy exists, so an outage usually shows empty, which is why the empty copy must not claim anything (for example "no games").

### 5.18 Floating tokens (hero)

8–10 words (`.tsx`, `git push`, `SELECT *`, `200 OK`, `e4 e5`, `Nf3`, `こんにちは`, `नमस्ते`, `p. 214`) in Plex Mono 13–16px, cream-100 at 14–22% opacity, only **inside the lamp cone** and never within 48px of any text block. Parallax 0.3–0.8 (depth per token) with mouse (±12px) and scroll. `aria-hidden`. Mobile: 4 tokens only, no mouse parallax. Reduced motion: static.

---

## 6. Illustration style (the code-built SVG room)

Goal: the room must look drawn by the same hand as Mero: flat fills, a thick dark wobbly outline, little hatch marks, soft amber rim light.

### 6.1 Rules

| Aspect | Rule |
|---|---|
| Outline | ink-900 `#1E1813`, **3px** at world scale for big objects (desk, shelf, monitor), **2px** for small objects (mug, pen, record), **1.5px** for details (book bands, keys). `stroke-linecap: round; stroke-linejoin: round`. |
| Wobble | Paths are drawn slightly irregular. A build script jitters path points by ±0.6px (seeded, stable). **No live SVG displacement filters** (too slow on big scenes). |
| Shapes | Simple geometric bases with rounded corners (radius 4–12 world units). No perfect long straight lines: long edges get one tiny bend. |
| Fills | Flat colours from the palette only. Max **3 tones per object**: base, shade (towards night-950), lit (towards amber). No gradients inside objects except the lamp glow and the monitor screen. |
| Hatching | Shade on cream/wood objects uses 3–5 short parallel strokes (ink-400 at 50%, 1.5px), the same "blush hatch" as the cat's cheeks. |
| Texture | One shared grain layer: tiled 256×256 noise PNG (~6 KB), `opacity: .07`, `mix-blend-mode: soft-light`, fixed over the room. Paper objects get their own 5% grain. **As built (M6):** the soft-light layer is camera only. Below 1024px, and on touch screens of any width, paper and the chess board get a flat tone of the same darkness (`--grain-flat`), no texture and no blend modes. |
| Lamp light | (1) A radial `--lamp-glow` layer on top of the wall/desk (normal blend, alpha). (2) Lit tones on the lamp-facing sides of objects. (3) A 1.5px amber-500 **rim line** on the lamp-facing edge of key objects (portrait frame, monitor, chess pieces, books in light) — same trick as Mero's rim light. |
| Shadows | Flat shapes in night-950 at 45% opacity, cast **away from the lamp**, hard edge with a 2px blur at most. No large blurred shadows. |
| Unlit vs lit (signature) | Objects outside the camera's current focus are drawn as **cream outlines at 22% opacity over their shade fill**. When the camera arrives, a circular mask grows from the lamp side and reveals the lit fills (700ms settle). Reduced motion and mobile: everything is shown lit. |
| Drawn vs typeset | **Drawn:** room, furniture, objects, cat, arrows, piece icons, tape, spine ornaments. **Typeset (real HTML text):** every word a visitor needs to read: headlines, notes, labels, book text, chessboard labels, live data, spine titles (as HTML overlaid on the art or SVG `<text>` with real characters, never outlined paths). |
| Doodles | Amber hand-drawn stars and sparkles (as in the pose sheet) are reused as decoration: 2px amber-400 strokes, max 3 per screen. |

### 6.2 Room object list and palette

| Object | Fill (base / shade / lit) | Notes |
|---|---|---|
| Wall | night-800 / night-950 / `#2A2F48` near lamp | faint vertical wallpaper stripes, 6% cream |
| Desk, shelf, side table | wood-700 / wood-800 / wood-500 | 2–3 grain lines per plank; the side table's top runs 96 world units further right (to x 2830, step 9): Mero stands behind its right end |
| Lamp | ink-900 body, amber-600 shade outside, amber-300 inside | bulb = amber-300 circle with soft glow |
| Engraving portrait | cream-100 print in a walnut oval frame (wood-500, 10px) | see §9 |
| Monitor | night-700 bezel, screen night-900 with a faint cream glow | content inside is HTML |
| Record player | cream-200 body, ink platter, amber-600 label | still (decoration only; the site has no music) |
| Envelope | cream-50, ink outline, wax seal amber-600 | |
| Cork board | `#8A6A48` / `#6E5238` / `#A88660` | pins = amber-400 dots with ink outline |
| Window (if approved) | night-950 sky, 3 tiny cream stars | open question |

### 6.3 Scene sketches

Full sketches: `design/room-desktop.svg` (hero composition at 1440×900 + camera frames) and `design/room-mobile.svg` (375-wide vertical walk). Per-section framing:

```
HERO (1440×900)                                   STATEMENT (camera on the paper)
┌──────────────────────────────────────────────┐  ┌──────────────────────────────────────────────┐
│[AK]        [Work How About Skills Contact] [✉]│  │                                              │
│                                              │  │      ┌────────────────────────────────┐      │
│ SAYING こんにちは      ╭────╮  "me, before     │  │      │ I [listen] to people, [design] │      │
│ Your site, my style,   │ ☺  │   coffee ↙"     │  │      │ the interface, [build] the     │      │
│   and code that goes   ╰────╯     ◓ lamp      │  │      │ backend and [ship] it — with   │      │
│   the extra mile.           ·  ·  ·  ·        │  │      │ (React)(Next.js)(Postgres) —   │      │
│ Abhishek Kushwah · full-  · cone ·  ◉         │  │      │ for real users.                │      │
│ stack, design-first   ┌─────┐ ·    ·  rec.    │  │      └────────────────────────────────┘      │
│ [See my work]         │ mon │ .tsx  Nf3       │  │   lamp glow upper-left, desk edge bottom     │
│        "Mero, the     └──┬──┘                 │  │                                              │
│  actual boss →"  ═══[keyboard + Mero zz]════  │  └──────────────────────────────────────────────┘
└──────────────────────────────────────────────┘
 Hero text block: cols 1–7 (max 788px; the headline wraps to 3–4 lines at 80px). Room focus: cols 8–12.
 Portrait sits above the monitor (cols 8–9), lamp in cols 11–12, cone across cols 8–12. The left of the
 room behind the text is plain dark wall: no objects, so text never sits on busy art.

PROJECTS                                          HOW I WORK
┌──────────────────────────────────────────────┐  ┌──────────────────────────────────────────────┐
│ Projects.                    ┌──────────────┐│  │ How I work. / One real project, five phases. │
│   Every piece has a story.   │ 8×8 board    ││  │ (sticky)   ┌────────────────────┐  (sticky)  │
│ body text, cols 1–4          │  ♕   ♘    ♖  ││  │ (sticky)   │  MONITOR: Queen UI │  (sticky)  │
│ ┌scoresheet┐                 │              ││  │            └─────────┬──────────┘            │
│ │RAPID 1840│                 └──────────────┘│  │ [Listen]-[Think]-[Design & Code]-[Ship]-[Measure] │
│ └──────────┘   All projects list ↓          │  │   index cards row below (4 × 300px)          │
└──────────────────────────────────────────────┘  └──────────────────────────────────────────────┘

ABOUT                                              SKILLS                        CONTACT
┌───────────────────────────────┐                ┌──────────────────────────┐  ┌──────────────────────────┐
│ About. / Chapters of a story. │                │ Skills. / Languages I    │  │ Your move.               │
│ ┌bookshelf──────────────┐     │                │ speak.  ┌cork board────┐ │  │ [Offer a draw]           │
│ │▌▌▐▌ Origins ▌▌ SBR▏▌▌ │ text│                │ [card   │ ♕ ♘ ♖ ♙ tokens│ │  │ email [Copy] · GitHub…   │
│ │▌▌▌▌▌ ✦reading ▌▌▌▌▌▌ │ cols│                │  stack] │   ╲threads    │ │  │   ✉ + Mero (sit)  ◉ rec │
│ └───────────────────────┘ 8–12│                │ levels pencilled in     │ │  │To be continued ⟵         │
└───────────────────────────────┘                └──────────────────────────┘  └──────────────────────────┘
```

---

## 7. Mero (the cat)

Mero is **she/her**. Use it in all copy, alt text and notes (decided 2026-12-08).

### 7.1 Art

The main art is pose sheet 2 (`concepts/cat-poses-2/*.png`, 16 cut-outs, ~400–490px). Style: charcoal fill (~`#3A3A3A`), thick wobbly near-black outline, fur tufts, hatched blush marks, amber eyes with slit or round pupils, amber doodle stars. Note: this art has a tiny nose and small mouths in some poses; the brief (cat art update) accepts this.

Baked place poses (step 9, `tools/bake-mero.sh` → `assets/mero/`): `sit-happy` (blink frame of `sit`), `peek`, `happy`, `curious-left` (mirrored so she looks left at the board, with the "?" copied back unmirrored). `sit-love` (`sit-happy` with hearts) was baked for the Contact cat and removed with her (step 8).

Asset rules:
- Export each pose as **WebP (and AVIF)** at 2× the largest display size, with the rim light **baked in** (see 7.3). Hero sleeping/stretch/hello poses need a new high-res export (≥ 600px wide) because the current ~460px files are sharp only up to ~225px CSS.
- `sleeping` + `sleeping-2` and `stretch` + `stretch-2` are near-identical drawings: alternate them at 4 fps for the **"boiling line"** idle effect for free. Off under reduced motion.

### 7.2 Size

| Context | Width (desktop / tablet / mobile) | Relation |
|---|---|---|
| Hero, asleep on keyboard | 240 / 180 / 140px | body ≈ 1.1 × keyboard width; lamp ≈ 2.2 × cat height; cat height ≤ headline block height |
| Projects: behind the side table's right end (`sit`, clipped at the tabletop) | 100 world units wide; 178 / 121px at 1440 / 1024; stack 112 / 88px (768 / 375) | 65 units of her show above the table, 41 units right of the board |
| About: peeking over the bookshelf crown (`peek`) | 158 world units; 204 / 148px at 1440 / 1024; stack 120 / 104px | the ledge line of the art on the crown's ink line |
| Logo avatar | 36px circle (head only) | |
| 404 | 280 / 220 / 180px | |

The cat never covers text or controls. Minimum 24px clear space from any text box.

### 7.3 Rim light and visibility on night

- Baked into each asset: a 1.5px amber-600 outer line at 70% opacity + an 8px soft glow of amber-400 at 28% (matches `concepts/cat-poses-2/preview.png`).
- Two baked variants per pose where useful: **lamp-left** and **lamp-right** (lamp side gets an extra 2px amber-300 rim at 55%). The scene picks the variant by where the lamp is.
- Eyes: no extra effect needed; they are already amber-400. In dark spots (bookshelf corner) you may add a tiny 6px amber glow behind the eyes only.
- Never apply live CSS `filter: drop-shadow()` to an animating cat (costly). Static filters on non-moving layers are fine.

### 7.4 Pose → moment map

| Pose | Moment |
|---|---|
| sleeping (+ sleeping-2 boil) | Hero: asleep on the keyboard; also the loading state |
| stretch (+ stretch-2) | Waking up as the first scroll starts |
| hello | Says hello after waking (pairs with the hello cycle); first visit only |
| walk | not used |
| peek | About: on the bookshelf crown |
| curious | Projects: a piece hovered / focused (the left-facing bake, `curious-left`); 404 page |
| curious-left | `curious` mirrored to look at the board, "?" unmirrored |
| sit | Projects (clipped by the table); the hero after hello |
| sit-happy | blink frame for sit: 300ms, every 7.2s in Projects, 6.6s in Contact |
| sit-love | Not used (removed). It was the Contact cat's pose (petting, and the "sent" note); she was tried on the window sill in step 8 and dropped. A Skills stack cat under the board was also tried and dropped: with nothing to sit on she looked pasted on |
| yarn | not used (a yarn cat in How I Work was tried in step 9 and dropped: she read as pasted on beside the monitor) |
| pounce | not used |
| surprised | not used |
| tada | case study "Final position" only |
| happy | petting where a front edge hides her (Projects, About) |
| fume | not used (step 9: no fume for errors or for petting) |

### 7.5 Accessibility

- All cat images in the room are decorative: `alt=""` / `aria-hidden="true"`.
- Exceptions with meaning: the **404** Mero (`alt="Mero the cat, looking guilty"`) and form feedback (the message text carries the meaning; the image stays decorative).
- The logo avatar is part of the logo link; the link label carries the meaning.
- Petting is a bonus, never needed; no information lives in it. In each place a real `<button type="button" aria-label="Pet Mero">`, transparent, lies over her visible body (≥ 44 × 44px at every size, ≥ 8px from other controls, radius 16px); it only exists once JS runs. Cursor `pointer` on hover devices, no hover motion. Focus: the two-ring focus on the button's rounded rect.
- Tab order: the button is the last stop of its section (Projects after the "All projects" list, About after the spines; How I Work and Skills have none). In camera mode a hidden (far-side) cat's button stays focusable (but takes no clicks until she is up); focusing it moves the camera to her scene. If the layout switches between camera and stack while a pet button has focus, the focus moves to the same place's button in the new layout (About has one in each).
- One shared polite live region in the room (`role="status"`): "Mero purrs.", alternating with "Mero purrs again." so a second pet is read too. Nothing is announced during the 1400ms cool-down; clicks then do nothing. Reduced motion keeps every timing (the pose still returns after 1400ms, Projects still goes back to `sit` 400ms after a hover); only the swaps are instant.
- No memory: no storage, no counters; every page view starts fresh.
- Forced colors: the button gets a system-colour outline on focus; the "prrr" note is hidden.

---

## 8. Motion

### 8.1 Tokens

```css
--ease-spring: cubic-bezier(0.3, 1.5, 0.5, 1);   /* small UI: pills, highlight, tilts, stickers */
--ease-settle: cubic-bezier(0.2, 0.8, 0.2, 1);   /* big moves: header, panels, camera, flips */
--ease-out:    cubic-bezier(0.25, 0.6, 0.3, 1);  /* fades, colour */
--ease-in:     cubic-bezier(0.5, 0, 0.75, 0);    /* exits only */

--dur-instant: 120ms;  /* press sink, colour on press */
--dur-fast:    200ms;  /* hover colour, exits */
--dur-spring:  500ms;  /* pills, highlight, tilts, label pops */
--dur-settle:  700ms;  /* header, panels, camera transitions, reveals */
--dur-scene:   900ms;  /* board flip, book open */
--dur-page:    800ms;  /* page flip */
```

GSAP equivalents: spring = `CustomEase` from the same bezier (or `back.out(1.6)`), settle = `power3.out`-like custom ease. Use the same token values in both.

### 8.2 Principles

1. **Two easings only.** Spring for small things you touch; settle for big things that move the world.
2. **Motion follows the visitor.** Scroll and hover drive almost everything. **Nothing plays unprompted** except: Mero's breathing (2px bob, 3.2s loop), slow blink, the hello cycle, and the header chessboard (§5.1). No sound ever plays without a click.
3. **Never block reading.** Text is readable before any animation runs (the hero headline is server-rendered and visible on first paint).
4. **Animate `transform` and `opacity` only** (plus SVG `stroke-dashoffset`). No animated blur, no animated `filter`, no layout properties.
5. **One thing moves at a time per area.** Max 2 concurrent large animations on screen.

### 8.3 Scroll choreography (desktop camera mode)

| Section | Scroll-driven | Triggered once |
|---|---|---|
| Hero | 0–40%: Mero stretch → hello; camera push-in to (1440,900, 1.15); floating tokens drift up. End: two-tone line "That's the room. / Here's how I work." fades in | Hello cycle starts on load |
| Statement | camera push to paper; words fill one by one (scrub 0.5); amber pills pop as their word fills; paper labels drop in | — |
| Projects | camera pans to the side table (settle); board **tilts up from 50deg to 0deg** to face the visitor; Mero is already behind the table's right end (§8.4) | Lamp reveal on the board; scoresheet slides in |
| How I work | pinned 5 × 100vh; step 1 notes appear (stagger 60ms); step 2 cross-outs draw; step 3 scan line sweeps (top→bottom, 1.2s mapped to scroll); step 4 terminal types `✓ deployed`; step 5 numbers pop + dotted threads draw | — |
| About | camera pans left to shelf; books get the lamp reveal left to right | Currently-reading glow fades in |
| Skills | camera to cork board; card stack slides in from the desk (settle) | Threads draw on hover/focus only |
| Contact | camera to the sill and the envelope; no cat in shot (the hero cat is out of frame) | "To be continued ⟵" at the very bottom |

**As built (`lib/room/world.ts`, `lib/room/trip.ts`, `RoomMotion.tsx`; 2026-12-22):**

- **Lengths** (screens): Hero 2.2, Statement 2.4, Projects **2.3**, How I work 6, About **2.1**, Skills **2.4**, Contact ends the page. Projects, About and Skills rest for at least 0.6 screen at 1440 × 900.
- **Follow:** the camera closes the gap to the scroll by time, `1 − e^(−dt / 84ms)` (18% per frame at 60 Hz, the same speed on every screen; a frame counts for 50ms at most).
- **Text between scenes:** the old text fades over the first 0.25 screen of the pan and rises 24px (panels and the paper sheet; How I work's stepper only fades). The new text fades in from 45% to 85% of the pan.
- **How I work, step change:** the old text fades in 120ms and hides; the new one starts 80ms in, 280ms settle, from 10px below going forward and 10px above going back. Hidden text leaves the Tab order at once.
- **Skills:** the cards' opacity is `min(1, 2.5 × --in)`: an empty board first, then the cards.
- **Trips:** a jump (header link, the logo, Home / End on the page itself, keyboard focus) to a scene 2 or more away, or over 2.5 screens, moves the camera straight there by time: `clamp(650, 500 + 0.3 × distance in world units, 900)` ms, `smooth` easing. Old text fades out in 180ms, then the page scroll jumps once and the focus moves with it; the new text fades in and rises 16px over the last 320ms. The board, books and cards left behind stay in the room until the end; cats swap half-way. The room takes no clicks meanwhile. Wheel, touch or a scroll key before the jump cancels it (text back in 150ms, camera in 250ms); after it the trip ends within 250ms. Shorter jumps keep the 1.2s glide (0.7s for focus; Home / End scroll natively). The logo and Home / End leave the focus where it is. No trip starts while the board lands after a case study. Phones and reduced motion: no trips.

Original plan: ScrollTrigger: camera `scrub: 0.8`; text reveals `scrub: false` (play once on enter at 70% viewport). Lenis: `lerp: 0.1`, `wheelMultiplier: 1`, disabled on touch (native scroll) and under reduced motion.

**Keyboard focus moves the camera:** when focus enters a section, scroll to that section's settled position (Lenis `scrollTo`, 700ms settle, or a trip when it is far; instant under reduced motion).

### 8.4 Mero in her places

(Step 9, `design/m9/SPEC.md`; replaces the guide walk, the paw prints, the pen knock and the meow egg.) Mero does not walk between sections: in each section she is **already sitting in a fitting place** when the camera arrives, and petting her makes her happy. Places: Projects (behind the side table's right end, watching the board), About (peeking over the bookshelf crown), Contact (on the window sill left of the envelope, step 8). She only sits where a real object holds her: How I Work and Skills have no place-cat (a yarn cat by the monitor and a Skills cat under the cork board in the stack layouts were tried and dropped, both looked pasted on), and the hero cat stays at the keyboard there. Data: `lib/room/cats.ts`; component: `components/cat/SceneCat.tsx`.

- **One Mero on screen.** Camera: each place-cat is pinned on her world spot (she moves and zooms with the room) and shows only while her scene is up; every swap happens while both spots are out of shot (if a long pan shows both, they swap half-way with a 200ms fade; a cat fading out stays pinned on her spot until the fade is over). The hero cat hides only while the Projects, About and Contact cats are up; in How I Work and Skills she is at the keyboard as before.
- **Never over content:** ≥ 24px from any text box, never over a control, and her pet button ≥ 8px from any other control. Stack reserves above the chess board: 56px (375) / 64px (768+), and her hit area stops 4px above the frame (only 6px thick on phones). Things in front of her (the tabletop, the shelf crown) are done with a clip line.
- **No entrance:** no fade-in, no scale-in; she is part of the room, like the lamp.
- **Grounded in the room's light:** the baked poses are brighter and flatter than the painted room, so each place has a fixed grade on her images (a static CSS `filter`, never animated): Projects `brightness(.84) sepia(.1)`, About `brightness(.8) sepia(.08)`. Projects and About need no contact shadow (the tabletop and the shelf crown stand in front of her feet). A Contact cat on the window sill was built in step 8 (own grade, feet overlapping the sill, a contact shadow) and dropped by the owner: even so she did not sit with the surroundings, so Contact has no place-cat.
- **Pose changes** inside a place: an opacity swap between stacked layers (140ms `--ease-out`) plus the squash on her feet, `scale(1.06, .92)` → 1, 250ms spring. Projects: a piece hovered, selected or focused → `curious-left` (CSS `:has()` on the board's own state classes), back to `sit` 400ms after (also under reduced motion, where the swap itself is instant). Contact: the form's "sent" note is up → `sit-love` (CSS `:has()` on the card's `data-state`), the blink stops, until "Write another".
- **Idle:** a slow blink only where a blink pair exists (`sit` → `sit-happy` for 300ms: Projects every 7.2s, Contact 6.6s; first after 2s), only while her place is in view and the tab is visible. Nothing else loops.
- **Petting** (click, tap, Enter / Space): `happy` (Projects, About, clipped) + the squash, and a handwritten **"prrr"** (Kalam 20px, amber-300, −6deg, aria-hidden) beside her head on the lamp side that rises 8px and fades out over 1200ms. The pose returns after 1400ms; that is also the cool-down.

### 8.5 Transitions into and out of case studies

**Board flip (to `/work/[slug]`):**
1. Piece moves to its target square: 450ms settle with a 12px hop. Optional "clack" (only if room sounds are on).
2. Camera centres the board (300ms).
3. The whole board flips `rotateY(0 → 180deg)`, 900ms settle, `perspective: 1400px`. Its back face is a **cream page** with the case-study header already set (same component as the real page).
4. At 85% of the flip, `router.push()` happens; the new page renders the identical cream header in the same spot (no visual jump), then the typeset reveal starts.
"Back to the board" plays it in reverse (700ms) and restores the scroll position and the focused piece.

**Book open:** spine slide-out (500ms spring) → Flip to open book (700ms settle) → page turn (800ms). Close reverses in 500ms.

**Reduced motion:** all three become a 200ms crossfade.

**In through the door, out by "Simple view"** (design/transitions/SPEC.md parts 4 and 5; `components/chrome/passage.ts`, `PassageLink`, times and geometry in `lib/home/passage.ts`). Desktop only (the camera's own query without the reduced-motion part); phones, tablets and short windows follow a plain link.
- **Door:** the door opens to the whole screen. Its opening grows from the frame to the screen's edges (700ms) and shows the whole room, a still of the hero frame (`assets/room/hero-1920.avif`, 27 KB, `tools/render-door.cjs`) that lands exactly on the real one. Around it stays a still copy of "/", so nothing goes dark, and the real page changes underneath at 120ms. When the opening has landed and `.room[data-ready]` stands still for 2 frames, the layer fades out (220ms). Gone after 2,500ms at the latest. Transforms only, so it keeps moving while the Study is built.
- The header switch uses the door too while at least half of the picture is on screen, else the short fade. The script (about 2 KB) loads once the page is idle; a click before that waits up to 400ms for it.
- **Every other link between the two pages** ("See these projects", footer, "Simple view"): night in 160ms, change page, out 240ms, 1,500ms at the latest.
- Escape or Back before the page change cancels (200ms); Back later removes the layer. Other clicks are ignored while the page is covered.
- **Reduced motion:** night 150ms in, change page, 150ms out.

### 8.6 Small interactions

| Interaction | Motion |
|---|---|
| Pill hover | lift 1px, shadow 4→5px, 200ms settle |
| Pill press | sink 4px, shadow → 0, 120ms; release 300ms spring |
| Nav highlight | left + width 500ms spring |
| Logo avatar hover | rotate -6deg 500ms spring |
| Header chessboard | moves north-east, 28px per 3s, linear loop; still when reduced motion |
| Copy → "Copied ✓" | width 500ms spring; text swap 150ms fade; revert after 2000ms |
| Paper label appear | from `translateY(-8px) rotate(+6deg)` to rest, 500ms spring |
| Legal-move dots | scale .6→1, 300ms spring, 30ms stagger |
| Flashcard flip | 600ms settle |
| Pet Mero | pose swap + squash 250ms spring; "prrr" rises 8px, fades 1200ms; 1400ms cool-down |
| Header hide/show | 700ms settle (opacity 500ms) |
| Popup open / close | 500ms spring / 200ms ease-in |

### 8.7 Reduced motion (`prefers-reduced-motion: reduce`) — static equivalents

| Normal | Reduced |
|---|---|
| Camera movement, Lenis | Off. Sections are a normal vertical page (same layout as tablet), native scroll |
| Lamp reveal | Everything lit from the start |
| Hero cat sleep → wake | Mero shown in **sit** pose, awake; no stretch |
| Hello cycle | First greeting only, static |
| Floating tokens, parallax | Static tokens (4), no parallax |
| Mero in places | Static idle pose, no blink; petting = instant pose swap, the "prrr" note fades in and out (150ms), no rise, no squash |
| Statement fill | Full sentence in ink, pills/labels in place |
| How I Work pinned steps | Not pinned; 5 static frames stacked, each with its caption |
| Architecture diagram build | Full diagram shown |
| Typeset reveal | Text shown at once |
| Flips (board, book, card) | 200ms (cards 150ms) crossfade |
| Spring overshoot anywhere | Becomes a 150ms opacity/colour change, no overshoot, no tilt |
| Boiling line, breathing | Off |
| Header slide | 150ms opacity |
| "To be continued ⟵" | Visible at the bottom, no slide |

Also offer an **in-room "Motion: on/off" control** (see open questions); it sets the same reduced mode and is remembered for the visit.

### 8.8 Motion budget

- 60 fps target on a mid-range laptop; at most **2 ScrollTrigger pins** active at once (How I Work, case-study diagram).
- Per scene, at most 1 large animated layer + small UI animations.
- No animation longer than 900ms that the visitor has to wait for. Any scripted sequence can be skipped by scrolling.

---

## 9. Icons and imagery

- **Icon set:** **Lucide** (2px stroke, round caps/joins, 24px grid) for all UI icons: copy, search, close, arrows, external link, play/pause, list, download, mail, github. Its stroke style matches the room outlines.
- **Custom icons** drawn on the same 24px / 2px grid: chess figurines (K Q R B N P), lamp, tally marks, horseshoe (SBR), steel ball. Stored as one SVG sprite.
- Icon sizes: 16 (inline in labels), 20 (in pills), 24 (stand-alone buttons). Colour = `currentColor`.
- **No brand logos** as decoration (tech names are paper labels with text). GitHub/LinkedIn links may use their simple glyphs at 20px.
- **Engraving portrait** (`concepts/portrait/engraving.png`): (1) on the back wall, upper-left of the desk, in a walnut oval frame, ~150×190px on the 1440 hero frame, lit on its lamp-facing side with a rim line; alt text "Engraving-style portrait of Abhishek". (2) Full size on the left page of the "Origins" book. (3) Optional: `/quick` header, 96px. Export as WebP at 2×, keep the ink-on-cream colours, never recolour to amber. The original photo is never shipped.
- **Project screenshots:** always the print treatment and chess-diagram frame (§5.9). Never full-bleed, never tilted 3D mockups, never device frames with glossy reflections.
- **Book covers** (Open Library): same frame, 2px ink border, `sepia(.12)`.
- **OG images:** the hero room at 1200×630 with the two-tone headline; per case study: the cream title block ("Game 3 · Pixel Sentinel · 1–0").

---

## 10. Accessibility and performance rules

### 10.1 Focus ring (works on night and on paper)

Two rings: ink inside, amber outside. On cream the ink ring shows (13.6:1); on night the amber ring shows (10.3:1).

```css
:focus-visible {
  outline: 2px solid transparent;            /* keeps a ring in Windows High Contrast */
  outline-offset: 2px;
  box-shadow: 0 0 0 2px var(--c-ink-900), 0 0 0 5px var(--c-amber-300);
}
/* Pills: keep their hard shadow and add the ring */
.pill:focus-visible { box-shadow: 0 0 0 2px var(--c-ink-900), 0 0 0 5px var(--c-amber-300), var(--pill-shadow); }
```
Never remove focus styles. Chess squares use an inset version (`inset 0 0 0 3px ink, inset 0 0 0 6px amber-300`).

### 10.2 Rules

- **Tap targets:** ≥ 44×44px for everything interactive (pills, squares, spines — spines get a padded hit area if drawn thinner, the SBR spine hit area is 44px wide), ≥ 8px apart.
- **Contrast:** only the pairs in §2.2. Text over the room art always sits on paper or on a solid night panel, never directly on busy illustration.
- **Text, not images:** all headlines, notes, labels, live data, spine titles, scoresheet, chess notation, result numbers, the statement sentence. The handwriting is a font, so it is real text too.
- **Colour is never the only signal:** result chips include words, annotation marks have hidden text, live chips have words, form errors have text + icon.
- **Language attributes:** `lang="ja"`, `lang="hi"`, `lang="ko"` etc. on greeting spans and floating tokens.
- **Landmarks:** header, main, one `h1` (hero), `h2` per section, footer. Skip link "Skip to content" (first focusable, a cream pill that appears at top-left on focus).
- **Dialogs** (menu sheet, book, form success) trap focus and restore it.
- **Font loading:** `next/font` self-hosted, Latin subset. **Preload only** Fraunces (`wght` 600 + italic 400 used in the hero) and Instrument Sans. Newsreader, Plex Mono, Kalam: `display: swap`, not preloaded (Kalam may use `optional` on slow connections). Greeting script subsets load after `load` event. Use `next/font` automatic fallback metrics (`adjustFontFallback`) so the swap does not shift layout. Font budget: ≤ 180 KB for first view.
- **Performance:** LCP element = the hero headline (text), never the room art. Room SVG for the hero ≤ 60 KB gzipped; other scenes lazy-load when 1 viewport away. Cat poses are WebP/AVIF, ≤ 25 KB each, only the hero poses (sleeping, stretch, hello) load first. Place poses (6 files in use: `sit`, `sit-happy`, `sit-love` (Contact), `peek`, `happy`, `curious-left`) load lazily with their scenes. Grain = one 6 KB tile. No video. Fixed scene heights → CLS 0.
- **Motion budget:** see §8.8. Pause all loops when the tab is hidden and when the element is off-screen.
- **Forced colors (Windows High Contrast):** pills keep their 2px borders (system colours); decorative glows are removed with `@media (forced-colors: active)`.

---

## 11. Tokens ready to paste (Tailwind v4 `@theme`)

```css
@theme {
  /* colour */
  --color-night-950: #070B16; --color-night-900: #0D1326; --color-night-800: #151E38;
  --color-night-700: #202D50; --color-night-600: #31426E;
  --color-mist-300: #C7D0E4; --color-mist-400: #8E9BB8; --color-mist-500: #6E7594;
  --color-cream-50: #F7F1E3; --color-cream-100: #EFE6D2; --color-cream-200: #E2D5BA; --color-cream-300: #CFC0A0;
  --color-ink-900: #1E1813; --color-ink-700: #3D352C; --color-ink-500: #5C5145; --color-ink-400: #7A6E5F;
  --color-amber-300: #F6C566; --color-amber-400: #F2C15A; --color-amber-500: #D9A13B;
  --color-amber-600: #C9803A; --color-amber-800: #7A4F0E;
  --color-wood-800: #2A1E19; --color-wood-700: #4A3426; --color-wood-500: #6B4A33;
  --color-square-dark: #75543E; --color-square-light: #E2D5BA;
  --color-mark-good: #246342; --color-mark-bad: #9E2F24; --color-mark-idea: #234B82;
  --color-mark-good-night: #7FC79A; --color-mark-bad-night: #F08C78;
  --color-sticky: #F3D78A; --color-cork: #8A6A48;
  --color-spine-sbr: #C49A52; --color-spine-oxblood: #4A2E2A; --color-spine-teal: #2F4A47;

  /* fonts (variables come from next/font) */
  --font-display: var(--ff-fraunces), "Iowan Old Style", Georgia, serif;
  --font-book: var(--ff-newsreader), "Iowan Old Style", Georgia, serif;
  --font-sans: var(--ff-instrument), system-ui, -apple-system, "Segoe UI", sans-serif;
  --font-mono: var(--ff-plex-mono), ui-monospace, Menlo, monospace;
  --font-hand: var(--ff-hand), "Bradley Hand", cursive;

  /* type */
  --text-display-xl: clamp(2.5rem, 1.62rem + 3.756vw, 5rem);
  --text-display-l: clamp(2.125rem, 1.465rem + 2.817vw, 4rem);
  --text-display-m: clamp(1.75rem, 1.222rem + 2.254vw, 3.25rem);
  --text-book-title: clamp(2rem, 1.472rem + 2.254vw, 3.5rem);
  --text-h2: clamp(1.5rem, 1.28rem + 0.939vw, 2.125rem);
  --text-h3: clamp(1.25rem, 1.162rem + 0.3756vw, 1.5rem);
  --text-body-l: clamp(1.125rem, 1.059rem + 0.2817vw, 1.3125rem);
  --text-body: clamp(1rem, 0.956rem + 0.1878vw, 1.125rem);
  --text-book: clamp(1.0625rem, 1.018rem + 0.1878vw, 1.1875rem);
  --text-small: clamp(0.875rem, 0.853rem + 0.0939vw, 0.9375rem);
  --text-label: clamp(0.75rem, 0.728rem + 0.0939vw, 0.8125rem);
  --text-hand-l: clamp(1.375rem, 1.199rem + 0.7512vw, 1.875rem);
  --text-hand: clamp(1.125rem, 1.037rem + 0.3756vw, 1.375rem);

  /* breakpoints */
  --breakpoint-sm: 30rem; --breakpoint-md: 48rem; --breakpoint-lg: 64rem; --breakpoint-xl: 90rem;

  /* radius + shadow */
  --radius-pill: 999px; --radius-card: 12px; --radius-panel: 20px; --radius-print: 4px;
  --shadow-pill: 0 4px 0 #1E1813; --shadow-pill-hover: 0 5px 0 #1E1813;
  --shadow-label: 0 2px 0 rgb(30 24 19 / .9); --shadow-cast: 4px 6px 0 rgb(7 11 22 / .35);

  /* motion */
  --ease-spring: cubic-bezier(0.3, 1.5, 0.5, 1);
  --ease-settle: cubic-bezier(0.2, 0.8, 0.2, 1);
  --ease-out: cubic-bezier(0.25, 0.6, 0.3, 1);
  --ease-in: cubic-bezier(0.5, 0, 0.75, 0);
}

:root {
  --sp-1: 4px; --sp-2: 8px; --sp-3: 12px; --sp-4: 16px; --sp-5: 24px; --sp-6: 32px;
  --sp-7: 48px; --sp-8: 64px; --sp-9: 96px; --sp-10: 128px; --sp-11: 192px;
  --margin: clamp(20px, 2.5vw, 36px);
  --section-y: clamp(64px, 4px + 8.5vw, 128px);
  --max-page: 1368px; --max-text: 66ch; --max-book: 1120px; --max-popup: 380px;
  --pill-h: 48px;
  --dur-instant: 120ms; --dur-fast: 200ms; --dur-spring: 500ms; --dur-settle: 700ms;
  --dur-page: 800ms; --dur-scene: 900ms;
}
@media (max-width: 767px) { :root { --pill-h: 44px; } }
@media (prefers-reduced-motion: reduce) {
  :root { --dur-spring: 150ms; --dur-settle: 150ms; --dur-page: 200ms; --dur-scene: 200ms; --ease-spring: var(--ease-out); }
}
```

---

## 12. Open questions for Abhishek

1. ~~Hello order~~ — answered: Japanese, Hindi, French, Dutch, English.
2. ~~Handwriting~~ — answered: Kalam (free web font, also writes Hindi), 2026-12-06.
3. ~~Window~~ — answered YES (2026-12-06): small night window on the right wall. Original question: **Window in the room?** A small night window on the right wall (stars; later maybe the visitor's real weather). Yes or no?
4. ~~Motion switch~~ — answered YES (2026-12-06). Original question: **Visible "Motion: on/off" switch** for everyone (thefold idea), e.g. as a small lamp-cord control near the footer (the music popup it also mentioned was dropped). Yes or no?
5. ~~Nav highlight colour~~ — answered: **ink** (A), 2026-12-06. Amber stays for Copy, buttons and cat eyes.
6. ~~Hero headline + statement~~ — answered 2026-12-06. Headline: "Your site, my style, / and code that goes the extra mile." Statement: "I **listen** first, **design** what you need, **build** it end to end with [React] [Next.js] [Postgres], and **ship** it to real people."
8. ~~Header chess pattern~~ — answered (2026-12-06): one glass pill; tilted 45° chessboard (14px squares) running across the left ~45%, logo + nav on cream chips (`design/header-glass-wide.*`, version C). See §5.1.
7. ~~Mero's mouth~~ — answered: happy with it, no redraw (2026-12-06). Original question: **Mero's mouth:** pose sheet 2 has a tiny nose and small mouths. The brief accepts this; confirm you are happy (no redraw needed).
