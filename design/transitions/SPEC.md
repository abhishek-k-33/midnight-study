# Study transitions: design spec

Written 2026-12-22 from the code only. No browser, build or test was run. Anything about how a
move *looks* is a judgement and is marked **[check on a recording]**.

Numbers marked **[computed]** come from running the pure functions in `lib/room/world.ts` in Node
with panel sizes worked out from the CSS (not measured in a page), at 1440×900 unless stated.
Treat them as close, not exact. File:line references are to this worktree on 2026-12-22; other
work in progress may shift them.

`demo.html` (same folder) shows the long jump, today against proposed, with real camera numbers.

## Direction

**One person walking through one dark room.** The camera moves like someone who knows where they
are going: it goes straight there, settles, and gives you time to read. Text leaves quickly and
arrives a little before you stop. Nothing new is added for show; most of this spec removes motion.

## Ranking

| # | Change | Visible gain | Effort | Risk | When |
|---|---|---|---|---|---|
| 1 | Header jumps go straight to the scene | High | M | Medium | **First PR** |
| 2 | More rest at Projects, About, Skills; text arrives sooner | High | S | Low | **First PR** |
| 3 | Same camera speed on every screen; stop repeated style writes | Medium | S | Low | **First PR** |
| 4 | Step in through the door | High | M | Medium | With the new "/" (plain plan, milestone 2) |
| 5 | Leave by "Simple view" | Medium | S after 4 | Low | With 4 |
| 6 | How I work: step text and screen stop cutting | Medium | S | Low | Second PR |
| 7 | Skills: no ghost cards | Low | XS | Low | Second PR |
| 8 | Logo, Home and End use the straight move | Medium | S | Medium | Second PR |
| 9 | The light dips between scenes | Medium | S | Medium (taste) | Try after 1–3 |

S/M are relative sizes. Why 1–3 first: they are the moments every desktop visitor meets, they live
almost entirely in `RoomMotion.tsx`, `world.ts` and `HashLink.tsx`, and 3 lowers the cost.

---

## 1. Header jumps go straight to the scene (first PR)

**Today.** `HashLink.tsx:138` glides the page: `lenis.scrollTo(y, { duration: 1.2, easing: settle })`,
where `settle` is cubic-out (`world.ts:259`). `RoomMotion.tsx:731` follows it, closing 18% of the
gap per frame. The duration is always 1.2s, however far it is.

**What is weak.** The camera replays every scene on the way.

| Jump | Page travelled | Fastest camera move **[computed, 60 Hz]** |
|---|---|---|
| Projects → How I work | 1.8 screens | 46 px per frame |
| Hero → Projects | 4.6 screens | 68 |
| Projects → About | 7.8 screens | 302 |
| Projects → Contact | 11.6 screens | 444, changes left/right direction 3 times |
| Hero → Contact | 16.2 screens | 649, changes direction 4 times |

Projects and Contact are near neighbours in the drawing (272 world units apart), yet the camera
visits the far wall and comes back. The five How I work steps also fire on the way.

**Proposed: a "trip".** Camera moves by time from where it is to the target's shot. The page
scroll jumps once, while no text is showing.

*Use a trip when* mode is `camera` and (the target is 2 or more scenes away, or the distance is
over 2.5 × `sceneUnit`). Otherwise keep today's 1.2s glide: I tested a softer start for short
jumps and it barely changed the peak (45 → 40–44), so it is not worth touching.

> **Replaced on 2026-12-23** (owner's review: "half the screen is dark"). As built, the door opens to the whole
> screen with the home page still visible around it, and no night: see DESIGN.md §8.5. The table below is the first version.

| Time | What happens |
|---|---|
| 0 | Camera starts. Current text (panel, sheet, list, hero copy, notes, tokens) fades 1 → 0 over **180ms** `--ease-out`, no movement |
| 180ms | Scroll moves instantly to the target; focus moves to the section (no scrolling) |
| 0 → D | View = `mixCamera(from, to, smooth(t), vw, vh, arcDip(from, to))` |
| D − 320 → D | New panel and its shade fade 0 → 1, linear, rising **16px** to 0 with `smooth` |
| D | Trip ends; scroll drives the camera again. No visible seam: `to` is already the scroll's own view |

**D = clamp(650, 500 + 0.3 × distance in world units, 900) ms.** Easing is the existing `smooth`;
it had lower peaks than the alternative I tried on nearly every trip.

Result **[computed]**: Projects → Contact 650ms at 17 px per frame (was 444). Hero → Contact 753ms at
28 (was 649). Projects → About, the longest, 900ms at 44 (was 302). No direction changes.

**Rules for the build**
- Start only after the router has pushed the hash (inside `afterHash`, as now), or Back breaks.
- `HashLink` asks the room with a cancelable window event, like `SHOW_SCENE_EVENT`. If nobody
  answers, it glides as today.
- `to` is always `viewAt(cur)`, read live. So scrolling after 180ms simply works, and the camera
  heads for the new place.
- Visitor input (wheel, touch, scroll key, Back) before 180ms: cancel the jump, bring the text
  back in 150ms and return the camera in 250ms. After 180ms: finish within 250ms.
- A second nav click starts a new trip from the current view, not from the old scene.
- At 180ms use `lenis.scrollTo(y, { immediate: true, force: true })` and set `target = cur = y`.
  Otherwise the 18% follow replays the room.
- Seated items (`seatAt`) and cats (`pinAt`) of the scene being left keep using the old scroll
  value until D, so the board leaves with the room and does not blink out. All others use the new.
- Cats swap at t = 0.5, using the present 200ms fade.
- Board tilt and `--lit` follow trip time: `smooth(clamp01(t / 0.9))`. How I work notes go up at
  t = 0.75.
- While it runs, set `data-trip` on `.room`; the board, shelf and cards take no clicks.
- Keyboard focus into a far scene (`RoomMotion.tsx:830`, 0.7s today) uses the same trip.
- `ChessBoard`'s own scrolling and the shelf's `SHOW_SCENE_EVENT` never start one.

**Reduced motion / phones.** No change: instant jump, as now. The code never runs there.

**Cost.** Lower. About 39–54 frames of one transform, against about 90 frames today that also run
every step. Slightly more JavaScript. Mobile: nothing at run time.

**Risk.** Medium: seated items, cats and Back all meet here.

**Test.** Unit: `tripMs(distance)` and the "is it a trip" rule; `test/hashlink.test.ts` must stay
green. Recordings at 1440 and 1920: Hero → Contact, Contact → Projects, Projects → About, step 3 →
Skills. Then: wheel at 90ms and at 400ms; two quick clicks; Back returns to the exact old scroll;
Tab continues inside the new scene; click a board piece straight after landing and re-run the board
flip and shelf frame tests.

## 2. More rest, and text that arrives sooner (first PR)

**Today.** Section lengths are Projects 1.8, About 1.8, Skills 2 (`world.ts:200, 222, 231`). Long pans
borrow from the previous scene's rest, down to 0.3 screen (`world.ts:444`). The old text is gone after
0.25 screen (`RoomMotion.tsx:686`); the next starts at 60% of the pan and ends at 100% (`:687`).

**What is weak [computed].** You travel more than you rest, and much of the travel has no text.

| Scene | Pan to reach it | Rest today | Rest proposed | No text before it: today → proposed |
|---|---|---|---|---|
| Projects | 1.31 screens | **0.30** | 0.74 | 0.54 → 0.34 |
| How I work | 1.50 (1.56 after) | 4.50 | 4.50 | 0.65 → 0.45 |
| About | 1.50 | 0.48 | 0.78 | 0.65 → 0.43 |
| Skills | 1.32 | **0.30** | 0.69 | 0.54 → 0.34 |
| Contact | 1.70 (1.71 after) | end of page | end of page | 0.77 → 0.52 |

0.30 screen is 270px, about three clicks of a typical mouse wheel. That is the time given to the
projects, the most important scene.

**Proposed**
- `len`: Projects **2.3**, About **2.1**, Skills **2.4**. Others unchanged.
- Text arrival: `clamp01((t − 0.45) / 0.4)`. Same fade length as today, 15% of the pan earlier, fully
  readable at 85%. Pan speed and easing stay.
- Text leaving: same 0.25 screen fade, plus up to **−24px** rise (`translate: 0 calc(var(--out) * -24px)`)
  on the panel and the paper sheet, matching how the hero headline leaves (−32px, `room.css:655`).
  Not on How I work's separate head and step boxes unless all its parts move together.

**Reduced motion / phones.** No change: these lengths and fades exist only in camera mode.

**Cost.** Page grows about 1,080px (7%) at 1440×900. No extra work per frame.

**Risk.** Low. Panels may cover art while still rising **[check on a recording]**; if so use 0.5
in place of 0.45. Cat hand-offs depend on lengths, so `cats.test.ts` must pass.

**Test.** `world.test.ts` (it already checks speed and minimum rest) and `cats.test.ts`; add "Projects,
About and Skills rest for at least 0.6 screen at 1440×900". Record a steady wheel scroll, down and up.

## 3. Same camera on every screen, fewer writes (first PR)

**Today.** The follow is a fixed 18% **per frame** (`RoomMotion.tsx:731`). On a 120 Hz screen the camera
catches up twice as fast; on a laptop dropping to 30 fps it trails twice as long. Lenis itself is
time-based, so the text and the room drift apart differently on each machine.

`apply()` also writes every variable on every frame, including values that have not changed
(`:655–664`, `:690–691`). `--mx/--my` are written on `.room` for every mouse move even far from
the hero (`:789`). On phones `--p` is written on `.room` for the whole page (`:713`), after two
layout reads, though only the hero picture uses it (`room.css:130`).

**Proposed**
- Follow by time: `cur += (target − cur) * (1 − Math.exp(−dt / 84))`, dt in ms, capped at 50. This equals
  today's feel at 60 Hz. Reset the clock when a new scroll burst starts.
- Remember the last written string per variable; write only on change.
- `--mx/--my`: set on `.hero__tokens`, and skip while `data-offscreen` is present.
- `--p`: phones only, set on `.hero__scene`. Camera mode has no CSS that reads it (check test
  scripts before removing it).
- Phones: when neither the hero picture nor the statement is within one screen, do nothing on scroll.

**Reduced motion.** Not affected (it returns earlier).

**Cost.** Lower on both desktop and phones. How much is **not measured**. It will not fix the 5s
mobile figure by itself: I expect that is mostly drawing and starting the page, which is
milestone 6 of the plain plan.

**Risk.** Low. Caches must be cleared in the effect's cleanup, or a mode change leaves stale values.

**Test.** Unit: one 33ms step equals two 16.5ms steps. Resize across 1024px and toggle reduced motion.
Compare a performance trace of the same scroll before and after, desktop and 4× slowed phone.

---

## 4. Step in through the door (with the new "/")

**Today.** The door is designed (`design/plain/SPEC.md` §6) but not built. "/" has a plain `next/link` to
`/study`: one page is replaced by the other with no link between them.

**Fix needed in the plain spec.** Lines 79 and 347 suggest `@view-transition { navigation: auto; }`. That rule
covers full page loads only. `next/link` changes page without one, so it would do nothing here.

**What Next 16.5 supports** (`node_modules/next/dist/docs/app/guides/view-transitions.md`): React's
`<ViewTransition>` works with no config flag, and `<Link>` takes `transitionTypes`. It needs Chromium 125+
or recent Safari / Firefox; others just swap pages. Browser Back and Forward do not animate.

**Why I would not use it for the door**
- The browser holds a still image while the new page is put in place. The Study is our heaviest
  page, so slow machines would freeze mid-move **[check on a recording if tried]**.
- A named element is drawn above the rest of the page, so the room would cover the headline.
- Once a `<ViewTransition>` is active, other navigations (such as the board flip's push) can trigger it.

**Proposed: carry the picture.** The board flip already does this: a layer on `<body>` that survives the
page change (`components/chess/flip.ts`). It works in every browser, keeps moving while the page is busy, and the
door picture *is* the room, so it can hand over to the real one.

| Time | What happens |
|---|---|
| Hover / focus | Existing "opens a little" hover. `/study` is prefetched by the link |
| 0 | Copy of the picture sits exactly on the door. Night layer (`night-900`) fades in, **260ms** `--ease-out`; the door frame disappears under it |
| 0 → 620ms | Picture grows from the door to where that part of the room will be. Transform only, `--ease-settle` |
| 280ms | Page is covered: `router.push("/study")` |
| 620ms, and room ready | Wait 2 frames, then both layers fade out, **240ms** `--ease-out`. The headline and the rest of the room appear around the picture |

About 860ms when the Study is ready in time. If not, the visitor sees the picture resting in the dark, not a
half-built page. After 2,500ms remove the layers anyway.

- **Lining up:** the export script in `tools/` must save which part of the room the picture shows, in hero
  frame units (`{x, y, w, h}`). The end position is then `HERO_REST` applied to that box. Without that number
  the picture will jump at the hand-over. The mockup's `room-preview.jpg` is not good enough for this.
- Use the 840px picture. It is slightly soft on large screens during the move **[check on a recording]**.
- "Room ready" = the camera has written its first transform. Add a `data-ready` mark.
- Second click ignored. Back or Escape before the push cancels it (picture returns in 200ms). Back later
  removes the layers. Ctrl/Cmd-click opens a tab as normal.
- Layers are `inert` and `aria-hidden`.
- Only for a door click. The header switch and `/study#work` use the short fade in part 5.

**Reduced motion.** 150ms fade to night, change page, 150ms fade back. No growing picture.
**Phones / tablets.** Plain link, no layer. The small picture is too far from the room's phone layout.
**Cost.** About 1–2 KB of script on "/", which the plain spec wants script-free. Load it on hover or focus,
desktop only; if it is not ready at click, follow the link normally.
**Risk.** Medium: a layer stuck over the page is the worst failure, hence the 2,500ms limit.
**Test.** Recording at 1440 and 1920, normal and slowed 4×; compare the last picture frame with the first room frame
(within 2px). Back mid-move, double click, offline click, keyboard Enter, returning visitor sent to `/study`.

## 5. Leave by "Simple view" (with 4)

**Today.** `Header.tsx:251` is a plain link; the page is swapped at once.

**Proposed.** Night layer fades in **160ms** `--ease-out`, change page, then fades out **240ms** once "/" is showing
at its top. Do not shrink the room back into the door: a visitor leaving from Skills never saw the
hero, and the exit should be quicker than the entrance. Remove the layer after 1,500ms at the latest.

If a route change ever needs `<ViewTransition>`, this small fade is the safer place to try it.

**Reduced motion.** 150ms each way. **Phones.** Plain link. **Cost.** One flat layer; reuses part 4.
**Risk.** Low; the cookie must be cleared before the page change (plain plan, milestone 3).
**Test.** From every scene, with the menu open, and Back afterwards returns to the same Study position.

## 6. How I work: stop the two cuts (second PR)

**Step text, today.** The old text gets `visibility: hidden` at once (`how.css:841`) while the new fades up
8px over 360ms (`how.css:1244`). So the box goes empty, then fills, always upward even when going back.

**Proposed.** Old text fades **120ms** `--ease-in` and then hides (delay the `visibility` change by 120ms). New
text starts after **80ms**, **280ms** `--ease-settle`, from **+10px** going forward, **−10px** going back (`data-dir` on the hold,
set where `data-step` is, `RoomMotion.tsx:619`). No animation when the scene first appears.

**Screen, today.** The monitor's content fades within 0.15 screen (135px) of the steps ending (`RoomMotion.tsx:623`,
`how.css:1051`): little more than one wheel click, while the camera is still resting on it.

**Proposed.** Screen and notes fade over **0.35 screen**. Pills keep 0.15, because they really do scroll over
the monitor. Give the two parts separate "no clicks" marks. **[check on a recording]**

**Reduced motion.** Text swaps at once, as now. **Phones.** No change: steps are stacked. **Cost.** Two short fades.
**Risk.** Low. Hidden text must stay out of the Tab order from the first frame.
**Test.** Scroll quickly through all five steps both ways; click step 1 → 5; arrow keys in the pills.

## 7. Skills: no ghost cards (second PR)

**Today.** Cards never go below 20% opacity while the camera approaches (`skills.css:590`), so faint cards lie on the
board for the first 60% of the pan. **Proposed:** `opacity: min(1, 2.5 * var(--in, 1))`: empty board, then cards arrive. The 40-unit
slide stays. Reduced motion and phones: no change. Cost: none. Test: record About → Skills, both ways.

## 8. Logo, Home and End (second PR)

**Today.** These jump the page natively, and the camera then chases the new position 18% per frame, crossing the whole room.
The logo is a link to `/study` (`Header.tsx:210`). **Proposed:** if already in the Study, send them through a trip from part 1.

Start it only from those two places. Do **not** treat every large scroll as a trip: the board's return places the page over
its first four frames (`ChessBoard.tsx`), and a trip there would break the flip landing. Scrollbar dragging stays direct.
Reduced motion and phones: as now. Test: logo from Contact; Home and End inside a form field still move the text cursor.

## 9. The light dips between scenes (try after 1–3)

**Today.** The room's light never changes; only the board responds (`--lit`, `RoomMotion.tsx:545`). Each arrival feels alike.

**Proposed.** One flat `night-950` layer in `.room__stage`, under the grain. Opacity `0.24 * 4t(1 − t)` over each pan or trip:
darkest half-way, clear on arrival, so each scene seems to light up. None on Hero → Statement (same desk).
It covers the room, not the text. The seated board, books and cards are HTML above the stage and would stay bright; if that looks wrong,
drop the idea. **[check on a recording: this one is taste]**

**Reduced motion / phones.** Off. **Cost.** One more screen-sized layer while moving. **Test.** Contrast at mid-pan; trace.

---

## Looked at and left alone

- **Depth / parallax.** The world is one flat drawing, so nothing near slides past anything far. Real depth means splitting
  the art into large layers: too heavy for this page. The camera's pull-back on long pans already shows the space.
- **Pan easing and speed.** `smooth` and the 1.2 speed limit are sound.
- **Hero push-in and headline hand-over.** The two lines never overlap. Good as is.
- **Phone entrance animations.** None exist. Keep it that way.
- **Board flip and shelf book.** Not redesigned. Two notes: `--lit` redraws the board's gradients each frame on arrival
  (`chess.css:59, 67`), which breaks the "transform and opacity only" rule; two fixed layers with opacity would be cheaper,
  but the flip copies the board, so leave it unless a trace shows it matters. And the back flip relies on scroll positions, so
  re-run its frame tests after part 1.
- **Opening `/study#about` directly.** The camera can only find its place after the script starts, so the hero shot may show
  first and then cut **[check on a recording]**. If visible, a 200ms fade from night on first placement is enough.

## First PR checklist

1. Part 3 (small, makes later recordings comparable). 2. Part 2. 3. Part 1.

Wait until the `/study` move is merged. Update `DESIGN.md` §8.3 with the new values.
Done when: unit tests pass, the board and shelf frame tests pass, recordings at 1440 and 1920 are reviewed, and a
phone trace is no slower than before.
