# Step 9 — Mero in her places + petting (design spec)

> **As built (2026-12-20) — read this first.** This spec was the starting point; the final decisions changed it:
> - Only **Projects** (behind the side table) and **About** (on the bookshelf crown) have a place-cat.
> - **How I Work**: the yarn cat was built, then dropped (looked pasted on: too big, floating, wrong light). How I Work keeps the hero cat at the keyboard, as before.
> - **Skills**: no cat in any mode (camera would shrink the board 17%; the stack cat floated on nothing).
> - **Contact**: no cat. She was built on the window sill in step 8 (2026-12-20; feet on the sill, a contact shadow, `sit-love` on "sent") and then dropped by the owner: she still did not sit with the surroundings. Contact keeps the hero cat's window (out of shot there). `sit-love` was removed with her. §2.5 below is history.
> - No "tada" on Ship (case study only), no "fume" anywhere.
> - A static colour grade (no animation) tones the place-cats to the room light.
> - DESIGN.md §7–§8 hold the up-to-date rules. The mockups kept here are for Projects and About only.


Status: design spec, 2026-12-14. Replaces DESIGN.md §8.4 "Mero's guide walk" and the paw-print / pen-knock / meow ideas.
Decided by Abhishek (2026-12-14): Mero does **not** walk between sections. In each section she is **already sitting in a fitting place** when the camera arrives, and **petting** her (click / tap / Enter) makes her happy.
Unchanged: the hero (asleep on the keyboard → stretch → hello → sit), the header avatar, the 404 page.

Evidence in this folder:
- `overview.png` — one sheet with the key mockups.
- `mock-camera-{1440,1024,1920,1280}-{work,workc,how-i-work,about,skills,contact}.png` — camera mode, the real poses laid over the live page at the proposed world spots (`workc` = a piece hovered → curious). The dashed amber box is the proposed pet hit area. Caveats: the How I Work mocks still show the hero cat at the keyboard (this spec hides her there); the Skills mocks inject the proposed 128px reserve; the Projects mocks draw the proposed table extension as a flat block; the Projects mocks inject `align-self: start` on the scoresheet.
- `mock-stack-{375,768}-*.png` — stack mode, same poses at the proposed element-relative spots, with the proposed reserve margins injected.
- `shots/` — untouched screenshots of each section at 1440 / 1024 (camera) and 768 / 375 (stack), the "before" set.
- Clearances were also measured with a script at 1024×640, 1024×768, 1280×720, 1280×800, 1366×768, 1440×900, 1536×864, 1920×1080, 2560×1440 (numbers quoted below).

---

## 0. Ground rules (apply to every place)

1. **One Mero on screen.** There is only one cat. A place-cat shows only while her scene is "home"; the hero cat hides when the visitor is past Statement. Every appear/disappear happens **while that cat is out of shot** (see §3.3), so the visitor never sees her pop in or out. No fade-in, no scale-in: she is simply part of the room, like the lamp.
2. **Never over content.** She never covers headings, body text, links, pills, cards, chess squares, the board label / "Open case study" pill, sticky notes, the scoresheet or the monitor screen. Minimum **24px** clear space from any text box and **8px** from any control (§7.2, §10.2). Checked with the mockups and the clearance script.
3. **Same hand, same light.** Every pose file is baked with `tools/bake-mero.sh` (rim light, 16px padding), exactly like the hero poses. No live filters on her.
4. **Bust poses need a front edge.** `curious` and `happy` are drawn as busts (cut at the chest, a tail stub at the left). They are only used where something in front of her hides her lower body: the side table (Projects) and the shelf crown (About). Full-body places (How I Work, Skills, Contact) use full-body poses only.
5. **Calm.** Idle motion is one slow blink every 6–9s where a blink pair exists. Nothing else loops. Everything is off under reduced motion.

## 1. New art (bake list)

Run `tools/bake-mero.sh` for these new poses (add them to its `for pose in …` list). All go in `assets/mero/`.

| File | Source | Notes |
|---|---|---|
| `sit-happy.png` | `concepts/cat-poses-2/sit-happy.png` | blink frame for `sit` |
| `peek.png` | `peek.png` | About |
| `yarn.png` | `yarn.png` | How I Work |
| `happy.png` | `happy.png` | petting reaction where a front edge exists (Projects, About) |
| `curious-left.png` | `curious.png`, **mirrored**, with the "?" doodle copied back unmirrored at the mirrored position | she must look **left, at the board**; a plain `scaleX(-1)` would print a backwards "?". Bake: `magick curious.png -flop` → clear the "?" box → composite the original "?" crop (top-right of the source, ~x 330–385, y 20–100) at the mirrored x. |
| `sit-love.png` | `sit-happy.png` + the three hearts cropped from `happy.png` composited around her head (left, top-right, right) | the full-body "happy": petting reaction for full-body places and Contact "sent" |

Facing: `sit`, `sit-happy`, `sit-love`, `yarn`, `peek`, `happy` are used unmirrored. Only `curious` needs the left-facing variant.

Sizes: sources are 393–486px wide. The largest display is How I Work at 1440 (≈ 204 CSS px wide) and 2560-wide screens (≈ 300px). At DPR 2 the optimizer serves the full source, as for the hero; nothing is upscaled beyond the hero's current state.

---

## 2. The places

Notation. World units (wu) as in `lib/room/world.ts`. "Box" = the pose image box **including** the 14px cut-out margin of the source (the baked 16px pad is handled the same way `Mero.tsx` handles `FOOT`). "Base" = where the bottom of the drawn art sits. "Clip" = a horizontal line; everything below it is hidden (the object in front). Pixel sizes are measured at 1440×900 (camera S given). z-order: in camera mode every place-cat is HTML inside her section (see §5), so she is drawn **above** the world art; "behind" an object is done with the clip line, never with real stacking.

### 2.1 Projects — behind the chess table's right end, watching the board

**Picture:** Mero stands behind the side table at its right end; head and shoulders show above the tabletop, to the right of the board, eyes on the board. When a piece is hovered or focused, she becomes `curious` (looking left at the board, with the "?").

Camera:
| | Value |
|---|---|
| Idle pose | `sit`, box 100 × 119 wu, left 2716, top 1070.5 (base 1186, i.e. her feet are below the table line) |
| Clip | y **1136** (the tabletop's back edge) → 65 wu of her shows: head, chest, tail tip |
| Curious pose | `curious-left`, box ≈ 102 × 103 wu, centred x 2766, base 1158, same clip |
| Petting pose | `happy`, box ≈ 109 × 103 wu, centred x 2766, base 1158, same clip |
| Blink | `sit-happy`, same feet as `sit` |
| On screen | 1440: 178px wide, 117px visible; 1024: 121 / 79px; 1920 & 2560: S 1.78 → as 1440 |
| Distance to board | 41 wu right of the board frame (≥ 49px at 1024) |

Two small changes are needed, both outside the cat:
1. **Widen the side table to the right** (`WorldArt.tsx` `SideTable`): top from x 2734 → **2830**, the right leg moves to x 2786–2804, the floor shadow extends to 2900→ clipped. `TABLE_SEAT` does not change. Without it her clipped bottom edge would hang in the air past the table end.
2. **Scoresheet top-aligned** in camera mode (`chess.css`, camera block): `.scene--work .work__sheet { align-self: start; }`. Today it is vertically centred and its bottom edge (1440: y 630; 1920: 708) lands where her head is (1440: y 612; 1920: 702). Top-aligned, it lines up with the intro panel's top and leaves ≥ 160px above her at 1440 and ≥ 115px at 1024 (measured).

Stack (≤ 1023 px, and wide reduced):
- She is behind the board's **top-right corner**: clip line = the top edge of `.cboard__frame`; right inset 20px (375) / 40px (768+); width 88px (375) / 112px (768+). About 60% of her height shows above the frame.
- Reserve: `.scene--work .work__board { margin-top: 48px }` (375) / 56px (768+), so she stays ≥ 24px below the lede ("Pick one to read its game.").
- Curious / happy: same clip, width 80 / 100px.
- Mock: `mock-stack-375-work.png`, `mock-stack-768-work.png`.

Curious hook (no JS, no change to `ChessBoard.tsx`):
```css
/* piece hovered (is-active), selected on touch (is-active), or keyboard focus on a piece */
.scene--work:has(.cboard__sq.has-piece.is-active, .cboard__sq.has-piece:focus-visible)
  .scene-cat:not([data-petted]) {
  .scene-cat__pose--sit, .scene-cat__pose--sit-happy { opacity: 0; animation: none; transition-delay: 0s; }
  .scene-cat__pose--curious-left { opacity: 1; transition-delay: 0s; }
}
/* back to sit 400ms after the condition ends */
.scene-cat__pose--curious-left { transition-delay: 400ms; }
```
It reads the board's own state classes only, never listens to its events, so it cannot interfere with the roving tabindex, arrow keys, Enter/Escape or the flip. Curious holds as long as the condition holds; it returns to `sit` 400ms after it ends (a `transition-delay` on the opacity, so a quick sweep across pieces does not flicker). While the board is `data-busy` (flip running) she stays as she is. `:has()` is supported in all evergreen browsers; without it she simply never turns curious.

### 2.2 How I Work — on the desk beside the monitor, playing with yarn

**Picture:** in front of the monitor's lower-left corner, on the desk, batting the yarn ball; the hero cat at the keyboard is gone (one-cat rule).

Camera:
| | Value |
|---|---|
| Pose | `yarn`, box 83 × 83 wu, left 1510, top 935 (base **1016**, the desk just left of the monitor stand) |
| On screen | 1440: 204px wide (S 2.45); 1024: 123px |
| Petting | `sit-love`, same base, centred x 1556 (she stops, sits and purrs, then goes back to the yarn) |
| Blink | none (`yarn` has no blink pair) |
| Hero cat | hidden while How I Work is home (see §3.3) |

**The catch (measured):** at this zoom the desk lies just above the step pills. Gap between her base and the top of the pills:
1024×768 +79 · 1280×800 +12 · 1440×900 +6 · 1536×864 −12 · 1280×720 −29 · 1366×768 −46 · 1920×1080 +102 · 2560×1440 +293 · 1024×640 +12 (px).
Rule: she needs ≥ 16px. So:
- **Lift the How I Work stage** in camera mode by `lift = clamp(0, base + 16 − pillsTop, cap)` px, where `cap = min(32px, notesTop − 74 − 16)` (the notes may not go under the header). The seated screen pulls the world up with it, so she rises too. This fixes 1440×900, 1280×800, 1024×640 and 1536×864.
- Where the lift is not enough (measured: 1280×720, 1366×768 — short, wide laptops), **the yarn cat is not shown** and How I Work keeps the hero cat at the keyboard exactly as today (sitting, partly behind the pills, decorative, no petting). RoomMotion decides once per measure and writes `data-hiw-cat="yarn" | "keyboard"` on `.room`.
- Open question Q1 offers the stronger alternative (shrink the stage instead).

Stack (and reduced): one cat only, in the **first frame** (Listen). She sits on the bottom-right of the first `.hiw-frame .hiw-mon__art` vignette, inside it (clipped by its rounded corners), base 30px above the vignette's bottom so the notes that overlap the vignette never cover her; width 80px (375) / 104px (768+); right inset 6 / 10px. Mocks: `mock-stack-375-how-i-work.png`, `mock-stack-768-how-i-work.png`. Frames 2–5 have no cat.

### 2.3 About — peeking over the top of the bookshelf

**Picture:** lying on top of the bookcase, behind the crown's front lip, eyes and paws over the edge, to the right of the plant (lamp side).

Camera:
| | Value |
|---|---|
| Pose | `peek`, box 158 × 103 wu, left 449, top 529.5 (base **628** = the crown's top edge, so the drawn ledge line in the art lands on the crown's ink line) |
| On screen | 1440: 204px wide, 126px tall, 41px below the header line; 1024: 148 × 96px |
| Petting | `happy`, box ≈ 113 × 107 wu, centred x 528, base 640, **clip at 627** (the crown hides her chest: she pops up a little, hearts out) |
| Blink | none |
| Clearances | plant ends at x ≈ 420 wu (29 wu gap); the HTML spines start ≥ 60px below the crown; the text panel is on the other side of the screen |

Stack: on the shelf's crown (`.scene--about .shelf` top edge), right end, right inset 18px (375) / 56px (768+, where the shelf is a single short row); width 104px / 120px. Reserve `.scene--about .shelf { margin-top: 56px }` (375) / 64px (768+), so she keeps ≥ 24px from "All chapters on one page" and the placeholder tag. Mocks: `mock-stack-375-about.png`, `mock-stack-768-about.png`.

### 2.4 Skills — sitting under the cork board

**Picture:** a short wooden ledge under the board's right column (lamp side, never the middle column); Mero sits on it, ears just touching the board's bottom rail.

The problem: the board fills the shot. Free space under it today: 1440×900 36px, 1366×768 38px, 1280×720 41px, 1024×768 83px, 1920×1080 80px. Nothing fits.

Decision:
1. **New art:** a ledge in `WorldArt.tsx` `CorkBoard`: x 1300–1490, top y **448**, 12 wu thick, wood-500 with the 2px ink line, two small brackets (like the hero's wall shelf), amber rim on its lit right end, hard shadow down-left.
2. **Framing reserve:** the camera cork sizing (`skills.css`, `.cork { --cork-w: … }`) subtracts a **128px** cat strip from the height term and shifts `top` up by half of it. Mocked with:
   ```css
   --cork-w: min(100vw - var(--panel-r) - 112px, (100svh - 74px - 96px - 128px) * var(--bw) / var(--bh), max(860px, 45vw));
   top: calc(74px + (100svh - 74px - 16px - 128px - var(--cork-w) * var(--bh) / var(--bw)) / 2);
   ```
   Careful: `skills.css` is being reworked by another agent right now: merge this **after** that work lands, and re-check that card text stays legible (the board gets ≈ 17% smaller at 1440×900).

| | Value |
|---|---|
| Pose | `sit`, box 86 × 102 wu, left 1353, top 349 (base **448** on the ledge); her ear tips overlap the board's bottom **frame rail** by ≤ 11 wu, never the cork |
| On screen | 1440 (with reserve): ≈ 100px tall |
| Blink | `sit` ↔ `sit-happy`, period **8.1s** |
| Petting | `sit-love`, same feet |

Stack: under the board (`.scene--skills .cork` bottom edge), right inset 16px, width 80px (375) / 96px (768+), with a flat contact shadow under her (the hero's `.mero-shadow` style; there is no drawn floor here). Reserve: `.scene--skills .cork { margin-bottom: 96px }`. Mocks: `mock-stack-375-skills.png`, `mock-stack-768-skills.png`. Nothing in the board's middle column, in any mode.

### 2.5 Contact — sitting beside the envelope (DROPPED in step 8; kept as history)

**Picture:** on the window sill, left of the envelope, in front of the window.

| | Value |
|---|---|
| Pose | `sit`, box 79 × 94 wu, left 1965, top 599 (base **690** = the sill top); 15 wu gap to the envelope |
| On screen | 1440: ≈ 122 × 146px |
| Blink | period **6.6s** |
| Petting | `sit-love` |
| "Sent" hook | (built in step 8, then removed with her) no script: `.scene--contact:has(.contact-card[data-state="sent"])` in `app/styles/cat.css` shows her `sit-love` layer (blink stopped, squash once) while the success note is shown, and lets go when "Write another" resets the form. Works after a POST without JS too. |
| Errors | no change to the cat (the error text carries the meaning; see Q3) |

Framing requirement for the Contact build: today's placeholder shot puts the sill only ~83px below the header at 1440×900 (her ears would be ~9px from the header). The Contact shot must put the **sill top ≥ 200px below the viewport top** at every camera size, so her head clears the header by ≥ 24px. (1280×720 and 1366×768 already do: `mock-camera-1280-contact.png`.)

Stack: in the Contact vignette (crop `[1830, 600, 400, 360]`, `slice`), same world spot mapped into the vignette (base 690, centre 2004) → about 64px wide at 375, 84px at 768. Mocks: `mock-stack-375-contact.png`, `mock-stack-768-contact.png`.

**Footer.** "Mero says goodnight." stays as it is. Her Contact spot is top-left of the shot, the footer line bottom-right: no overlap at any measured size.

---

## 3. When she appears

### 3.1 Already in place
No entrance animation in any mode. In camera mode she is there when the camera arrives because she was put there while the spot was still out of shot (3.3). In stack/reduced she is static in the layout.

### 3.2 Pose changes inside a place
Opacity swap between stacked pose layers (all layers present, one visible), exactly like `Mero.tsx`: 140ms `--ease-out`. Plus, outside reduced motion, the existing squash on the cat wrapper: `scale(1.06, .92) → none`, 250ms `--ease-spring`, transform-origin at her feet. Used for curious ↔ sit and for petting.

### 3.3 Hand-off between places (camera mode)
For each camera leg A → B (from `buildLegs`), precompute once per measure (sampling the leg like `legPeak` does, N = 60):
- `tA` = the first t at which A's cat box is fully out of the viewport (+40px margin);
- `tB` = the last t at which B's cat box is still fully out of the viewport.

A's cat is shown for t < tA, B's cat for t > tB. Normally tA ≤ tB and both switches are invisible. If a long pan's pull-back shows both spots at once (tA > tB), switch at t = (tA + tB) / 2 with a 200ms opacity cross-fade (the only visible fade; she is small and the camera is moving fast at that moment).
The hero cat is "A" for the Statement → Projects leg and "B" for Projects → Statement (scrolling back up).
Outside a cat's legs (before its incoming leg starts, after its outgoing leg ends) she is `opacity: 0; pointer-events: none` and her transform is cleared — the same far-side rule as seated elements (`seatAt`). Not `display: none` (keeps the button in the Tab order, see §6).

### 3.4 Idle
- Slow blink only for `sit` places (Projects idle, Skills, Contact): `sit` → `sit-happy` for **300ms**, then back. Pure CSS: a `step-end` keyframe on the two layers with a per-place period (Projects **7.2s**, Skills **8.1s**, Contact **6.6s**, so they never sync and each sits in the 6–9s range), first blink delayed 2s.
- Runs only while her place is in view: `animation-play-state: paused` unless the cat has `data-live` (camera: set by RoomMotion when her scene is home; stack: one IntersectionObserver over all `.scene-cat`, threshold 0.25). Also paused while the tab is hidden.
- Boiling line: not used (no place pose has a near-duplicate pair; only sleeping and stretch do).
- No breathing loop on place-cats (keeps the motion budget at one idle per scene).
- Reduced motion: no blink, no squash, nothing moves.

---

## 4. Petting

| | Spec |
|---|---|
| Element | a real `<button type="button" class="scene-cat__pet" aria-label="Pet Mero">`, transparent, over her hit area. The images stay decorative (`alt=""`, wrapper `aria-hidden="true"`). |
| Hit area | her visible body, minus the doodle stars: ~76% of the box width × the visible height, **≥ 44 × 44px** at every size (smallest measured: Contact vignette at 375 ≈ 52 × 60px). Radius 16px. Never overlaps another control; ≥ 8px apart. |
| Cursor | `pointer` (only on `(hover: hover)`). No hover motion: the cursor is the only hint. |
| Focus | the standard two-ring focus (`:focus-visible`, §10.1) drawn on the button's rounded rect. In camera mode, focusing it moves the camera to her scene (it is inside the section, so `onFocusIn` already does this). |
| Keyboard | Enter / Space (native button). |
| Tab order | **last in its section**, after the section's main content: Projects after the "All projects" list; How I Work after the four index cards (camera) / after frame 1's notes (stack); About after the spines; Skills after the cork board; Contact after the form. |
| Reaction | pose → `happy` (Projects, About; clipped) or `sit-love` (How I Work, Skills, Contact), squash 250ms spring, and a handwritten **"prrr"** (Kalam 400, rendered 20px, amber-300, `rotate(-6deg)`, `aria-hidden`) appears beside her head on the lamp side, rises 8px and fades out over **1200ms** (`--ease-out`). Pose returns after **1400ms**. |
| Announcement | one shared polite live region in `Room` (`<p class="sr-only" role="status">`): "Mero purrs." Alternate with "Mero purrs again." on consecutive pets so the text changes and is re-read. Nothing announced during cool-down. |
| Cool-down | 1400ms (the reaction length). Clicks during it do nothing (no stacking, no fume — the old "clicked 5 times in 10s → fume" rule is dropped; Q3). |
| Memory | none. No storage, no counters; every page view starts fresh. |
| Reduced motion | the pose swap happens instantly (no squash), "prrr" appears and disappears with a 150ms opacity change, no rise. Same timings otherwise. |
| Touch | a tap pets her (the button is a normal tap target); it never interferes with the board's tap-to-select (separate element, outside `.cboard`). |
| During curious | petting wins: `happy` shows for 1400ms, then back to whatever the board state says. |

"prrr" size: the cat is scaled with the world, so RoomMotion writes `--cat-k` (= S / u, the world zoom) on each pinned cat and the note uses `font-size: calc(20px / var(--cat-k))`. In stack, `--cat-k: 1`.

---

## 5. Build notes (component, performance)

**One component:** `components/cat/SceneCat.tsx` (server component)
```tsx
<SceneCat place="work" />   // place: "work" | "how-i-work" | "about" | "skills" | "contact"
```
- Reads a `PLACES` table (world box per pose, clip line, stack rule, blink period, petting pose) from a new `lib/room/cats.ts` — pure data next to `world.ts`, unit-testable (e.g. "every camera box is ≥ 24px from the panel at 1024 and 1440").
- Renders: `.scene-cat[data-place]` → `.scene-cat__clip` (overflow hidden when the place has a clip) → one `.scene-cat__pose--{pose}` layer per pose with `next/image` (`alt=""`, `loading="lazy"`, `draggable={false}`) → `.scene-cat__prrr` → `<PetButton />`.
- `PetButton` is the only client code in the component: it renders **nothing on the server** and the button after mount (so there is never a dead button without JS). It toggles `data-petted` on the cat for 1400ms, writes the live region, and handles the cool-down. ~1 KB.
- Placed as the **last child of each section's `.scene__hold`** (Tab order + camera focus for free).

**Camera pinning (RoomMotion):** a small `pinned` list next to `seated`: `{ el, i, box }`. Per frame, for cats on a current leg only (usually one), set `transform: translate(x, y) scale(k)` from the world box and the current view, minus the hold's current top (the same cached-geometry maths as `seatAt`, no `getBoundingClientRect` in the loop), and `--cat-k`. Write `data-live` / `opacity` / `pointer-events` from the hand-off table (§3.3). Cost: 1–2 style writes per frame. Also writes `data-hiw-cat` (§2.2) and hides the hero `.mero` per §3.3.

**Images per place** (unique files; `sit` is already loaded by the hero, same URL → cached):
| Place | Layers | New downloads |
|---|---|---|
| Projects | sit, sit-happy, curious-left, happy | sit-happy, curious-left, happy |
| How I Work | yarn, sit-love | yarn, sit-love |
| About | peek, happy | peek |
| Skills | sit, sit-happy, sit-love | — |
| Contact | sit, sit-happy, sit-love | — |
Total new: **6 files**, WebP/AVIF from the optimizer, budget ≤ 25 KB each at the requested width → ≤ 150 KB for the whole page, all lazy (none in the first view). `sizes`: camera `(min-width: 1024px) 15vw` (How I Work 15vw; Projects/About/Contact 13vw; Skills 8vw), stack `(min-width: 768px) 120px, 104px`. Hidden layers use `opacity: 0`, not `display: none`, so the reaction poses are already fetched (lazily, with the scene) before the first pet — no blank frame.

**No JS:** the server render shows every place-cat in her stack/reduced position, static, in her idle pose; no pet button; no blink (CSS blink also needs `data-live`). In camera layouts without JS the cats are `visibility: hidden` until RoomMotion pins them (`.scene-cat:not([data-pinned])` inside the camera media query), so none of them sits at an unpinned top-left corner.

---

## 6. Accessibility checklist

- All cat images decorative (`alt=""`, wrapper `aria-hidden="true"`); only the pet button is exposed, named "Pet Mero".
- No focus traps; the button is a single Tab stop at the end of its section.
- A far-side (hidden) cat's button stays focusable; focusing it moves the camera to her scene, where she becomes visible. (Same model as the board's squares.)
- Petting is a bonus: no information lives in it.
- Live region is polite and quiet during cool-down.
- Forced colors: the button gets a system-colour outline on focus; the "prrr" note and doodles are hidden (like the room-note arrows).
- Reduced motion: static poses, instant swaps, no blink, no squash, no rising note.
- Touch targets ≥ 44px, ≥ 8px from other controls (checked against the mock hit boxes).

## 7. Edge cases checked

| Case | Result |
|---|---|
| 1024×768 camera | all five fit (mocks `mock-camera-1024-*`). Projects needs the scoresheet top-aligned. |
| 1024×640 (shortest camera) | How I Work needs a 4px lift; others fit. |
| 1280×720, 1366×768 | How I Work falls back to the keyboard cat (no yarn). Others fit. |
| 1920×1080, 2560×1440 | all fit. Side note: in my captures the scoresheet **overlapped the board's right edge** at 1920 and 2560 (board 966–1554 vs sheet 1372–1612 at 1920). It may be a capture-timing artefact of the board's arrival transform, but worth a check — it is not caused by this step. |
| < 640px tall | stack mode: the stack rules apply. |
| 375 | every stack cat is ≥ 24px from text and buttons with the listed reserves (mocks). |
| Footer "Mero says goodnight." | untouched; no overlap. |
| Statement | the hero cat is still the Statement cat (awake on the keyboard); no place-cat there. |

---

## 8. DESIGN.md changes to merge (line numbers as of 2026-12-14; the file is being edited, so match by heading)

| Where | Change |
|---|---|
| §4.4, the "Mobile vertical walk" paragraph (≈ line 344): "Mero walks down the left gutter between them." | → "Mero is not in the gutter; she sits in a place inside some sections (§8.4)." (The name "vertical walk" for the layout can stay.) |
| §5.11 Contact (≈ lines 543–557): "Mero **fume** pose (small, 96px)" on error, "+ Mero **happy** pose" on success | → the place-cat reacts (`sit-love` on success, `data-cat-mood="happy"`); no separate feedback sticker (one cat on screen). Error: text only (pending Q3). |
| §5.14 As built note (≈ line 574): "Not done: Mero's 'tada' on Ship (… milestone 9)" | → "Dropped in step 9: How I Work's Mero plays with yarn; no tada" (pending Q2). |
| §7.1 (≈ line 690): "The 'mrrp!' note is still used for the meow egg." | → delete the sentence. Add the new baked files from §1 of this spec. |
| §7.2 size table (≈ lines 701–705): rows "Guide walking…", "Peek over a section edge", "Contact (sit by envelope)", "Form feedback (happy / fume)", "Chess hover (curious)" | → replace with one row per place from §2 (world size + px at 1440/1024/375). Keep hero, logo avatar, 404. |
| §7.4 pose map (≈ lines 725–735) | walk → "not used". peek → "About: on the bookshelf crown". curious → "Projects: a piece hovered/focused (left-facing bake); 404". sit → "Projects (clipped), Skills, Contact". sit-happy → "blink frame for sit, 300ms every 6.6–8.1s". yarn → "How I Work, on the desk beside the monitor". pounce, surprised → "not used". happy → "petting where a front edge hides her (Projects, About)". New rows: sit-love (petting in full-body places; Contact sent), curious-left. fume → "not used in step 9 (Q3)". tada → keep "case study Final position" only. |
| §7.5 (≈ line 742) | expand with §4 and §6 of this spec (button, tab order, live region, no memory). |
| §8.3 table (≈ lines 780–784) | Projects: "Mero walks along the table edge" → "Mero is already behind the table's right end (§8.4)". How I work: "…`✓ deployed`, Mero tada" → drop "Mero tada". Contact: "Mero walks in and sits" → "Mero is already on the sill". |
| §8.4 "Mero's guide walk" (≈ lines 790–792) | → rename **"§8.4 Mero in her places"** and replace the paragraph with §0, §3 and §4 of this spec (short form). Keep the squash numbers (they are reused). |
| §8.6 (≈ line 820): "Paw prints (desktop)" row | → delete. Add "Pet Mero: pose swap + squash 250ms spring; 'prrr' rises 8px, fades 1200ms; 1400ms cool-down". |
| §8.7 (≈ line 832): "Floating tokens, parallax, paw trail" | → "Floating tokens, parallax". Add a row "Mero in places: static idle pose, no blink; petting = instant pose swap, 150ms note fade". |
| §9 (≈ line 856): custom icons "paw print" | → can be dropped from the sprite if nothing else uses it. |
| §10.2 performance (≈ line 893) | add "Place poses (6 files) load lazily with their scenes". |
| §4.4 / §6.3 sketches, §6.2 object list | add "cork-board ledge (Skills)" and "side table: 96 wu longer on the right (Projects)". |

---

## 9. Open questions for Abhishek

- **Q1 How I Work on short wide laptops (1280×720, 1366×768).** There the yarn spot does not fit above the step pills, so she stays at the keyboard as today (sitting, no yarn, no petting). Alternative: shrink the How I Work monitor stage by about 8–10% on those sizes so the yarn spot fits everywhere (the screen text gets a little smaller). Recommendation: keep the fallback; most visitors on those screens will not notice.
- **Q2 "Tada" on the Ship step.** The old plan had Mero do "tada" at step 4. With one cat on screen it would be the yarn cat switching to `tada` (a bust with a laptop, which needs a front edge she does not have there). Recommendation: drop it; keep `tada` for the case study's "Final position" only.
- **Q3 Fume.** The old spec used `fume` for form errors and for "petted too often". Both dropped here (calm, and `fume` is a bust). OK to drop, or bring `fume` back as a small sticker next to the form's error text?
- **Q4 Skills reserve.** Making room under the cork board shrinks the board about 17% at 1440×900. If that hurts the cards' legibility, the fallback is: no cat in Skills in camera mode (she still sits under the board on phones and tablets).
