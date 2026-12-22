# Pre-rendered room pictures for phones and tablets

Status: **recipe only, not built.** Milestone 6, second part.

## Why

In the stack and reduced layouts the room is still live SVG: the hero vignette, five
identical monitors in How I work, and the Contact corner. The browser styles, lays
out and paints every path. A picture is decoded once, away from the main thread.

After the first part of milestone 6 (counted from the markup, not timed):

| Live SVG in the stack layout | Elements |
|---|---|
| `WorldDefs` sprite | 252 |
| One monitor vignette (five shown) | 193 copied by `<use>` |
| Contact vignette | 200 copied by `<use>` |
| Hero vignette (`RoomFrameArt`) | about 190 copied by `<use>` |
| `RoomFront` (keyboard strip over Mero) | 4 paths, stays live |

## What to render

World units are those of `lib/room/world.ts`. Frame units = world minus (720, 370).

| File (`assets/room/`) | Used by | Crop | Largest CSS width | Master PNG |
|---|---|---|---|---|
| `hero-frame.png` | `HeroFrame` | frame `[700, 50, 740, 850]` | 978px (tablet, 920px box) | 1920 × 2205 |
| `monitor.png` | all How I work stages | world `[1510, 746, 310, 238]` (`MON_CROP`) | 520px | 1240 × 952 |
| `contact-sill.png` | `ContactScene` | world `[1830, 600, 400, 360]` (`sceneDef("contact").crop`) | 720px | 1440 × 1296 |

Notes on the crops:

- **Hero:** one file for phones (`--cx 744, --cw 696`) and tablets (`--cx 700, --cw 740`):
  the wider crop holds the narrower one. It is 30 units taller at each end than the
  visible crop (y 80 to 870) because the parallax moves the art by up to 12px, which is
  about 22 units at 375px. Do not trim it.
- **Hero layers:** bake `#rm-frame-bg`, `#rm-frame` and `#rm-frame-vig` only. The
  portrait, Mero, `RoomFront`, the tokens and the notes stay live on top.
- **Monitor:** bake the wall and the frame only. The HTML screen covers the drawn one.
- **Contact:** wall, frame and `#sc-envelope`.
- No grain in any file. No rounded corners: CSS clips them.

## How to render

Commit PNG masters. `next/image` makes the AVIF / WebP sizes, as it does for Mero and
the portrait (`next.config.ts`: `formats: ["image/avif", "image/webp"]`). No hand-made
AVIF files, no `srcset` by hand.

1. Build and start the site, open `/study` in Chromium at 1440 × 900, device scale 1.
2. In the page, add for each row an `<svg>` in a `position: fixed; inset: 0 auto auto 0;
   z-index: 9999` box at the master's pixel size, `viewBox` = the crop:
   - hero: `<use href="#rm-frame-bg"/><use href="#rm-frame"/><use href="#rm-frame-vig"/>`,
     `viewBox="700 50 740 850"`
   - monitor: `<use href="#rw-bg"/><use href="#rm-frame" x="720" y="370"/>`,
     `viewBox="1510 746 310 238"`
   - contact: the same two plus `<use href="#sc-envelope"/>`, `viewBox="1830 600 400 360"`
3. Make the viewport at least the master's size and take a Playwright element screenshot
   (PNG) of each box. Save to `assets/room/`.
4. Keep the script as `tools/render-room.cjs`: any change to `RoomArt.tsx` or
   `WorldArt.tsx` means running it again.

A browser may not be needed. `sharp` (already installed with Next) drew this same markup
without errors when the first part was checked. If its output matches a Chromium
screenshot by eye, use `renderToStaticMarkup` plus `sharp` instead: faster, and it can
run in CI to catch a stale picture.

## Component changes

1. **`Vignette`** (`WorldArt.tsx`): take `src` and `sizes`, render
   `<Image src alt="" sizes loading="lazy" className="vignette__img" />` in place of the
   `<svg>`. Keep the wrapper's inline `aspect-ratio`, `--ar` and `aria-hidden`: the layout
   does not change. CSS: `.vignette__img { position: absolute; inset: 0; width: 100%;
   height: 100%; object-fit: cover; }`.
   - monitor `sizes`: `(min-width: 48rem) 520px, calc(100vw - 56px)`
   - contact `sizes`: `(min-width: 64rem) 50vw, (min-width: 48rem) 560px, calc(100vw - 56px)`
2. **`HeroFrame`** (`Hero.tsx`): replace `<RoomFrameArt>` with an `<Image>` placed in frame
   units: `left: 700/1440`, `top: 50/900`, `width: 740/1440`, `height: 850/900` (use `pct`).
   `sizes="(min-width: 64rem) 600px, 107vw"`. Class `hero__art-img`,
   `display: none` under `CAMERA_QUERY`, like `.hero__art` today.
3. **`WorldDefs`**: nothing outside the camera uses the sprite any more. Move its content
   into `<WorldBackdrop>`'s own `<defs>` and delete the component, `.world-defs` and
   `lib/room/parts.ts`. The backdrop is `display: none` outside camera mode, so phones then
   style no room art at all. Check gradients in Firefox after resizing from stack to camera.
4. Leave `content-visibility: auto` on `.vignette`; it does no harm.

## Things to get right

- **LCP.** An `<img>` can become the largest contentful paint; the SVG could not. DESIGN.md
  §10.2 wants the headline to be it. Measure at 375 and 768. Give the hero picture
  `loading="eager"` and `fetchPriority="low"`, never `preload`. If it still becomes the
  LCP element and is slower than the headline, keep the hero as SVG and swap only the
  monitors and Contact, which are most of the elements.
- **Desktop must not download them.** Lazy images under `display: none` are not fetched;
  eager ones are. So the hero needs a `<picture>` with an empty source for `CAMERA_QUERY`,
  or `loading="lazy"`. Check in the network panel at 1440.
- **Banding.** The dark wall gradients may band at the default quality of 75. If so, add
  85 to `images.qualities` and use it for these three files.
- **While loading**, `.vignette` shows night-900. Give the hero box the same.
- **Reduced motion on desktop** uses these pictures too: check it at 1440.

## Expected savings

Estimates to confirm with a trace, not measurements.

- Room SVG elements styled and painted by a phone scrolling the whole page: from about
  1,600 (252 + 190 + 5 × 193 + 200) to 4.
- Five monitors share one decoded picture instead of being painted five times.
- Extra download: three small pictures. Budget: 120 KB in all at 375px, device scale 3.
  If they go over it, lower the largest size first.
- HTML size does not change: the camera's art is still in the page, because the server
  cannot know the layout.

## Accept it when

- Screenshots at 375, 768 and 1440 (reduced motion) match the SVG version by eye.
- 1440 camera mode is unchanged and requests none of the three files.
- Layout shift stays 0, and the median of three mobile Lighthouse runs before and after
  shows less main-thread time.
