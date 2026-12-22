# Step 8: Contact — architecture (design/m8/ARCHITECTURE.md)

## Summary

- **The form.** The Contact scene becomes a real section. It has a single-tone "Your move." heading and an amber pill that is a native `<details>/<summary>`, so it opens the form in place with or without JS. Under it is a short link list.
- **Shared form code.** One client `ContactForm` posts to one Server Action `sendContact`, through `useActionState` with a permalink of `/#contact`. With no JS this is a plain POST that re-renders the page. With JS you get "Sending…", client-side zod errors, a card flip and focus moves.
- **Server side.** The action is a thin wrapper around a testable pipeline: parse → spam check → rate limit → **store (empty slot, filled in step 7)** → deliver → result.
- **Sending.** Email goes through Resend's REST API with plain `fetch`, so no new dependency. With no API key, the action fakes the send in dev and previews, and fails gently in production.
- **Spam and rate limits.** Spam checks are a honeypot plus a client-measured time-to-fill. Rate limiting is a **Vercel WAF rule (the real limiter)**, backed by a small in-memory limiter. The limiter moves to Supabase in step 7.
- **Mero: DROPPED (owner decision, 2026-12-20).** She was built on the sill in camera and stack modes with a `sit-love` success hook, then removed: she did not sit with the surroundings. Contact has **no place-cat** in any mode; the hero cat keeps its window there and is out of shot. `sit-love` and its bake step were removed. The **new Contact shot** (`[1960, 560, 300, 480]`) is kept: it puts the sill at least 238px below the viewport top and keeps the hero cat wholly out of frame at every tested camera size.

### Next docs I relied on
All are under `/home/minimystical/Development/Portfolio/node_modules/next/dist/docs/app/`:
- `guides/forms.md`: `useActionState`, the `(prevState, formData)` signature, zod validation, pending state.
- `guides/server-actions.md`:
  - an action is a POST to the page;
  - CSRF Origin check and the 1MB body limit;
  - no page re-render unless the action revalidates, refreshes or sets cookies;
  - "Failed to find Server Action" after a deploy, which should be shown as a retry path.
- `getting-started/mutating-data.md:132`: forms that call Server Actions still submit with JS off.
- `guides/data-security.md:476` and `guides/backend-for-frontend.md:834-868`: rate limiting. An in-memory limiter counts per instance and resets when the instance restarts. Use a shared store or the host's rate limiting.
- `api-reference/config/next-config-js/cacheComponents.md`:
  - navigation uses Activity, so hidden routes keep their state and DOM;
  - Node runtime only: do not add a `runtime` export.
- `guides/preserving-ui-state.md:101,176-186`: hidden pages stay in the DOM, so use `useId` for label, `aria-describedby` and form ids. Form values and results survive navigation.
- `guides/redirecting.md:83`: `redirect` in an action sends a 303 when JS is off. This is only the fallback path, see Risk 1.
- `guides/environment-variables.md:169`: variables without `NEXT_PUBLIC_` exist only on the server.

### Resend facts (checked 2026-12-20)
- `POST https://api.resend.com/emails` with `Authorization: Bearer re_…`. A `User-Agent` header is **required**; without it you get a 403.
- Body fields: `from`, `to`, `subject`, `text`, `reply_to`. An `Idempotency-Key` header stops duplicates for 24h.
- Success returns `{ id }`. Rate limits: 10 requests/s per team. Free plan: **100 emails/day, 3,000/month**, and going over returns a 429.
- `onboarding@resend.dev` can only send to **the email address of the Resend account**. Anything else gets a 403 "You can only send testing emails to your own email address". A contact form always sends to the owner, so this works **as long as the Resend account is created with `abhishekonwork33@gmail.com`**. The visitor's address goes in `reply_to`, so pressing "Reply" in Gmail writes to the visitor.

**SDK or fetch:** use `fetch`. It is one POST with four headers. The `resend` package would add a dependency and gain nothing.

---

## Components

### New files

| File | Responsibility / interface |
|---|---|
| `lib/contact/schema.ts` (shared, no `server-only`) | `LIMITS = { name: [1, 80], email: 254, message: [10, 4000] }`. `contactSchema` (zod v4): trim; name strips CR/LF and control chars; `z.email()`. `parseContact(fd: FormData \| Record<string,unknown>) → { ok: true, data } \| { ok: false, errors: FieldErrors, values: ContactValues }`. Plain-language messages. Types `ContactValues`, `FieldErrors`, `ContactState` (below). `INITIAL_STATE`. |
| `lib/contact/spam.ts` (pure) | `spamCheck({ honeypot, elapsed }) → "ok" \| "honeypot" \| "too-fast"` (`elapsed` is the raw form value). The honeypot field is `hp_x91` (`HONEYPOT`); any non-empty value is a hit. Too fast: `0 ≤ elapsed < 3000`. Only a honeypot hit drops a message; too fast is delivered with the subject prefix `[maybe spam] ` (`MAYBE_SPAM`). Missing or NaN elapsed counts as **ok**, because a no-JS person has no timer. |
| `lib/contact/rate-limit.ts` (pure) | `interface RateLimiter { hit(key: string): Promise<{ ok: boolean; retryAfterS?: number }> }`. `memoryLimiter({ perKey: 5, global: 30, windowMs: 10*60_000, now = Date.now })`: a sliding window in a module-level `Map`, pruned on each hit. |
| `lib/contact/config.ts` (`server-only`) | `contactConfig(env = process.env) → { mode: "live" \| "pretend" \| "unconfigured", apiKey?, to, from }`. Rules: key set → `live`. No key and `VERCEL_ENV === "production"` → `unconfigured`. Otherwise (local dev, local `next start`, previews) → `pretend`. Defaults: `to = env.CONTACT_TO_EMAIL ?? site.email`, `from = env.CONTACT_FROM_EMAIL ?? "Portfolio contact <onboarding@resend.dev>"`. Read at call time, never in `next.config.ts` `env`. |
| `lib/contact/deliver.ts` (`server-only`) | `interface ContactDeliverer { send(msg: ContactMessage): Promise<{ ok: true; id: string } \| { ok: false; kind: "rejected" \| "quota" \| "upstream" \| "timeout" }> }`. `resendDeliverer(cfg)` calls `fetch` with `AbortSignal.timeout(8000)` and these headers: `Authorization`, `Content-Type: application/json`, `User-Agent: midnight-study-portfolio/1.0`, `Idempotency-Key: contact-<sha256(JSON body) hex[0..32]>` (the whole body, so a different sender, recipient or text is never a repeat). Body: `{ from, to: [to], reply_to: email, subject: ("[maybe spam] " if flagged) + "Portfolio: " + name, text }`, text only and never HTML. Maps 4xx → `rejected` (logs the Resend `message`; a 403 means the sender restriction), 429 → `quota`, 5xx or network → `upstream`, abort → `timeout`. 409 `concurrent_idempotent_requests` (the same email is already being sent) → `{ ok: true, id: "concurrent" }`; any other 409 (same key, different body) → `rejected`. `pretendDeliverer(log)` logs and returns `{ ok: true, id: "pretend-<n>" }`. |
| `lib/contact/process.ts` (`server-only`) | `processContact(fd: FormData, ctx: { ip: string; now: number }, deps: { limiter: RateLimiter; deliverer: ContactDeliverer \| null; store?: ContactStore; mode }) → Promise<ContactState>`. **The step-7 seam lives here** (see below). |
| `lib/contact/action.ts` (`"use server"`) | `sendContact(prev, formData)` reads `await headers()` for the IP (`x-forwarded-for` first hop, else `x-real-ip`, else `"unknown"`), builds the real dependencies once per module and calls `processContact`. Never throws for expected failures. |
| `lib/contact/*.test.ts` | Unit tests, see the test plan. They already match the vitest `lib/**/*.test.ts` include. |
| `components/contact/ContactCard.tsx` (client) | Holds `round` state `{ n, values? }` and a ref with the last submitted values; renders `<ContactBoundary key={round.n} onReset><ContactForm startOpen initialValues onSend onAnother … /></ContactBoundary>`. "Write another" bumps `round` with empty values; the boundary's "Try again" bumps it with the last submitted values, so a thrown action loses nothing. Props `copy: ContactCopy` (room or plain), `email`, `permalink`. |
| `components/contact/ContactForm.tsx` (client) | Renders the `<details class="contact-card">` (its `<summary>` is the amber pill) and the form. `useActionState(sendContact, INITIAL_STATE, permalink)`. Fields use `useId()` ids. Has the honeypot and the hidden `elapsed` input (stamped on input and again in `onSubmit`). Client zod check in `onSubmit`. The card has `data-state="form" \| "sent"`. "Write another" links to `permalink` with `?write`, so without JS it reloads an empty form. Pending UI, focus management and live region are in the a11y section. |
| `components/contact/ContactBoundary.tsx` (client class) | Error boundary. An action that throws (deploy skew, network, a WAF 429 seen with JS on) shows the error card: "That didn't go through. Email me directly: <email>" with a mailto link and Copy, plus a "Try again" button that resets. |
| `components/contact/ContactLinks.tsx` (server) | The short list: email as a mailto link plus the existing `<CopyEmail>` from `components/chrome/CopyEmail.tsx`, then GitHub, LinkedIn and LeetCode. **Résumé: hidden while `site.resumeUrl` is null.** When it is set, show "Résumé · PDF · NN KB", with the size read via `fs.statSync(public + url)` at render. The page is static, so this happens at build time. |
| `components/room/ContactScene.tsx` (server) | `<section id="contact" data-scene="contact" class="scene scene--contact" data-side="right">`. Order: hold → panel (number label, h2 "Your move.", one line of text, `ContactCard`, `ContactLinks`), the stack vignette wrapper with `<SceneCat place="contact" layout="stack">`, and `<SceneCat place="contact" layout="camera">` last. DOM order = reading order = tab order, with the pet button last (SPEC §2 tab order). |
| `app/styles/contact.css` | Card (cream letter paper, max 560, the margin line/ruled lines from §5.x paper), field states (§5.11 table), the honeypot hide class, Kalam three-dot "Sending…", the flip, camera and stack overrides, the mood `:has()` rules. Imported in `app/globals.css` after `cat.css`. |
| `.env.example` | Lists `RESEND_API_KEY=`, `CONTACT_TO_EMAIL=`, `CONTACT_FROM_EMAIL=` with comments. `.gitignore` already allows it. |

### Changed files

| File | Change |
|---|---|
| `components/room/Room.tsx:16-27, 79-81` | Remove the `COPY` and `ORDER` placeholder; render `<ContactScene site={site} />`; update the doc comment. |
| `components/room/Scene.tsx` | Becomes unused once Contact is real. Delete it, or keep it if any placeholder still uses it (none after this). |
| `lib/room/world.ts:227-233` | Contact `key: { box: [1960, 560, 300, 480], s: 2.2 }`. Leave `crop` as it is. Update the comment. |
| `lib/room/cats.ts:184-201` | Remove the TODO. Add `tone` for the window light (start at `brightness(.86) sepia(.06)` and tune it by eye). Re-check `stack.w` against the vignette mapping below. |
| `lib/room/cats.test.ts:121,148` | Stop excluding `contact` (`q.id !== "contact"`). Expect `catShown(win, "contact", legs[idx("contact")].y1 + 1)` to be true and the hero cat false there. Hero windows stay at 3. |
| `lib/room/world.test.ts` (or `cats.test.ts`) | New framing test, see the test plan. |
| `components/room/RoomMotion.tsx:778-781` (`settledRange`) | For the **last** scene, the end of the range is the maximum scroll (`document.documentElement.scrollHeight - vh`). Without this, tabbing to Submit or the links in the taller panel makes `onFocusIn` scroll back to the section top and hide the focused field. No other change: pinned cats are found automatically through `.scene-cat--camera` (`:222`), and the room `ResizeObserver` (`:845`) already re-measures when the card opens. |
| `app/styles/room.css` (camera block, `:675-690`) | `.scene--contact { height: auto; min-height: calc(var(--len) * max(100svh, 62.5vw)); }` and `.scene--contact .scene__hold { position: relative; height: auto; min-height: 100svh; }`. Contact is the last scene, so its panel simply scrolls (it only had 0.2 screen of hold). The open form can then be taller than a 640px window with no inner scroll area. The panel width stays `min(33rem, 40vw)`, so the free area and the shot do not change. |
| `app/styles/cat.css:290` | Contact mood and stack placement, see "Mero" below. |
| `app/quick/page.tsx:413-470` | Under "Email me", add `<ContactCard copy={PLAIN_COPY} permalink="/quick#q-contact" email={site.email} />` with no chess words. The existing `ContactRow` list stays. The `/quick` Résumé row is left as it is (out of scope). |
| `app/page.tsx:10` | Comment only ("Contact is a placeholder" is no longer true). |
| `DESIGN.md` §5.11 + §8.4 + §10.2 (sit-love now in use), `PLAN.md` row 8 ("saved in DB, visible in admin" → moved to step 7), `design/m9/SPEC.md:166` (hook is now `:has()`, see below), `README.md`, `MY_GUIDE.md` | Documentation. |

---

## Server action: signature and states

```ts
// lib/contact/schema.ts
export type Field = "name" | "email" | "message";
export type FieldErrors = Partial<Record<Field, string>>;
export type ContactValues = Record<Field, string>;           // echoed back, truncated to LIMITS
export type ContactState =
  | { status: "idle" }
  | { status: "invalid"; errors: FieldErrors; values: ContactValues; n: number }
  | { status: "sent"; dev?: true; n: number }                // spam also gets this (silent)
  | { status: "error"; reason: "limited" | "unconfigured" | "failed"; values: ContactValues; n: number };
// n = submission counter (prev.n + 1): a new object identity for focus effects

// lib/contact/action.ts
"use server";
export async function sendContact(prev: ContactState, formData: FormData): Promise<ContactState>;
```

### Pipeline (`processContact`)

1. **Parse** with `parseContact`. On failure return `invalid` with `errors` and `values`. Values are echoed back because React 19 resets an uncontrolled form after an action. The fields render `defaultValue={values.x}`, so the reset restores what the visitor typed. This also re-fills fields after a no-JS POST.
2. **Spam check** on the honeypot (`hp_x91`) and `elapsed`. A honeypot hit: `console.warn("[contact] spam", kind)` and return `sent` with no `dev` flag, so bots get no signal; nothing is delivered and nothing is stored (step 7 too: storing it would skip the rate limit). Too fast is **not** dropped, because a person using autofill + paste can be fast: the message is flagged `maybeSpam`, delivered with a `[maybe spam] ` subject, and (step 7) stored with status `spam` (or `received` when there is no deliverer, so the spam purge cannot delete an un-emailed message). Timing alone never loses a message.
3. **Rate limit** with `limiter.hit(ip)`. When blocked, return `error/limited`.
4. **Store**: `await deps.store?.record(msg, "received")`. This does nothing in step 8 (`store` is undefined).
5. **Deliver**, by mode:
   - `unconfigured`: `console.error("[contact] RESEND_API_KEY missing in production")`, return `error/unconfigured`.
   - `pretend`: log, return `sent` with `dev: true`. Log the whole message only when `NODE_ENV === "development"`. On previews, log only the name, email domain and message length.
   - `live`: if the send fails, return `error/failed`. Step 7 keeps this: `sent` only when the email went out. A saved message whose email failed is marked `failed` and the visitor still gets `error/failed` (the direct-email fallback).
6. Return `sent`.

### What the visitor sees

| State | Room copy | /quick (plain) copy |
|---|---|---|
| invalid | Field errors under the inputs (§5.11 style) | same |
| sent | "Sent. It’s on its way to my inbox." + "Write another" | "Sent. Thanks, I'll reply soon." |
| sent + dev | the above plus a small dev-only note: "Dev mode: nothing was emailed (no RESEND_API_KEY). It's in the server log." | same note |
| error/limited | "That's a lot of letters at once. Try again in a few minutes, or email me directly: <email>" | plain equivalent |
| error/unconfigured, failed, boundary | "That didn't go through. Email me directly: <email>" (mailto + Copy) | same |

Error messages: name "Please tell me your name." · email "That email doesn't look right. Check for a typo?" · message "A few more words, please (at least 10 characters)." · too long "Keep it under 4,000 characters."

Keep "piece" and "board" out of all form copy. The `/quick` chess-word check in `suite.cjs:658` scans for them.

---

## Data flow

**With JS:**
1. The visitor clicks the pill. `<details>` opens, the card fades or tilts in, the pill turns ink-outline with its chevron turned, and focus moves to Name (`focus({ preventScroll: true })`, then the card's top is brought to 24px under the 74px header if it was above it or Name is below the fold; Lenis when present). The same happens for the note after a send; field and alert focus use `scroll-margin-top: 98px`. After a send the pill is hidden.
2. The hidden `elapsed` input holds ms since open. It is updated on every `input` event and again in `onSubmit` right before the action, so it is open→submit even when the visitor autofills, pastes, then reads for a while.
3. On submit, `onSubmit` runs zod. If invalid: `preventDefault`, show errors, focus the first invalid field. No request is sent.
4. If valid, React dispatches `sendContact`. `pending` is true: the button says "Sending…", has `aria-disabled` and ignores a second submit; inputs are `readOnly` and styled cream-200. Fields are not `disabled`, because disabling would drop focus to `<body>`.
5. The action returns. On `sent`, the card flips and focus goes to the note. On `invalid` or `error`, the card shows the messages and focus moves as described in a11y.

**With JS off:**
1. `<summary>` opens the form natively. Native `required`, `type=email`, `minLength`, `maxLength` apply; JS sets `noValidate` only after hydration.
2. POST to `/#contact`. That is the permalink in the form's `action`; the fragment is not sent but is kept for the scroll.
3. Next runs the action and renders `/` with that state. React passes the action state into `useActionState` on the server render.
4. `<details open>` is rendered because the status is not `idle`. The browser lands on `#contact`.
5. Refresh/re-POST is deduplicated by the Resend Idempotency-Key for 24h. "Write another" is a real link (`/?write#contact`, `/quick?write#q-contact`) that reloads the page with an empty form; the pages stay static.

---

## Spam and rate limit: recommendation

| Option | Verdict |
|---|---|
| In-memory per instance | Weak alone: counts are per instance and reset on cold start (`backend-for-frontend.md:868`). On Vercel Fluid compute, instances are reused, so it still catches bursts. **Keep it as a cheap second layer** (5 per IP per 10 min, 30 global per instance per 10 min to protect the Resend 100/day quota). |
| Upstash / Vercel KV | A real shared limiter, but a new account, a dependency and secrets, for a portfolio. **No.** |
| **Vercel WAF rate-limit rule** | Available on Hobby (1 rule, fixed window 10s–10min, key = IP, 1M allowed requests/month included, and blocked traffic is not billed). It runs before the function, so floods never reach Resend. **Recommended as the real limiter.** |
| Defer to Supabase (step 7) | The `contact_attempt` table becomes the durable limiter behind the same `RateLimiter` interface. Planned, not needed now. |

**WAF rule:** if Method = POST and Path = `/`, or Method = POST and Path = `/study` → Rate Limit, fixed window 600s, 5 requests, key IP, action 429. Server Actions POST to the page path. These are the only POSTs in the app today (no other `"use server"`).

Two side effects:
- With JS, a 429 makes the action throw, and `ContactBoundary` shows the "email me directly" card.
- With JS off, the visitor sees Vercel's 429 page. That is acceptable for an abuse case.

**Timing check:** a client-measured `elapsed`, unsigned. An HMAC'd render timestamp is not possible here. The home page is a static prerendered shell (cacheComponents), so a server stamp would be frozen at build time. Putting it in a dynamic Suspense hole would not reach the no-JS form, because streamed boundaries need JS to be swapped into place. To be honest about what this catches: honeypot and timing stop dumb form-fillers. A headless bot running JS can get past both, which is why the WAF limit and the Resend daily quota (100) cap the damage. Next's built-in Origin check blocks cross-site POSTs.

**Honeypot:** `<div class="hp" aria-hidden="true"><input name="hp_x91" type="text" tabIndex={-1} autoComplete="one-time-code" /></div>`. No label and a meaningless name, so browser and password-manager autofill (which matches on names and labels like "website") leaves it empty; a hit drops the message silently. `.hp` is off-screen with `position: absolute; left: -10000px` and must not use `display: none`, which some bots skip.

---

## Env vars (server-only; never `NEXT_PUBLIC_`, never in `next.config.ts env`)

| Var | Needed | Default |
|---|---|---|
| `RESEND_API_KEY` | Production only | none: production shows "not configured", everything else fakes the send |
| `CONTACT_TO_EMAIL` | optional | `site.email` (must equal the Resend account email while using `onboarding@resend.dev`) |
| `CONTACT_FROM_EMAIL` | optional, only after a domain is verified | `Portfolio contact <onboarding@resend.dev>` |

`VERCEL_ENV` is set by Vercel and read to pick the mode.

---

## Accessibility

- **Pill:** `<summary class="pill pill--amber">` is exposed as a button with expanded/collapsed state natively. It is 56px tall. Hide its marker (`list-style: none`, `::-webkit-details-marker`). On open (with JS), focus Name.
- **Labels:** each sits above its field and is tied to it with a `useId` id.
- **Errors:** errors use `aria-invalid="true"` and `aria-describedby="<id>-err"`. The error text has an "!" icon (`aria-hidden`), so colour is never the only signal (§10.2). The hint "(at least 10 characters)" is also in `aria-describedby`.
- **Focus after a submit:**
  - invalid → the first invalid field (it then reads its error);
  - sent → the note's heading (`tabIndex={-1}`);
  - error → the error box (`role="alert"`, focusable).
  - Effects key on `state.n`, so repeat submits refocus. On a no-JS render, `autoFocus` is not used; the `#contact` jump is enough.
- **Live region:** one `role="status"` inside the card announces "Sending…". Results are read through the focus move and are not announced twice.
- **Honeypot:** `aria-hidden` and `tabIndex=-1`; it never enters the tab order.
- **Targets and focus ring:** fields are 48px and the message box at least 160px (128px in camera mode when the window is under 760px tall). Every control is at least 44px. Focus ring per §10.1 on cream (the ink ring shows).
- **Reduced motion:** the flip becomes a 150ms crossfade, the dots are static ("Sending…" plain), Mero's pose swap is instant (as for petting).
- **Forced colors:** fields keep 2px system borders.
- **Textarea:** no `data-lenis-prevent` (it let the wheel through to the page mid-glide, a jitter); Lenis runs with `allowNestedScroll: true`, so the textarea gets the wheel only while it can still scroll that way.

## Layouts

- **Stack / reduced** (phones, tablets, ≥1024 reduced): one panel with the text, pill, card (full width up to 560) and links, plus the vignette (`crop [1830,600,400,360]`) with Mero on the sill. At ≥1280, Name and Email share a row; below that they stack.
- **Camera:** the panel is on the right (`data-side="right"`). When the form is open, the links move under the card. The panel scrolls as normal content (room.css change above), so a 1024×640 window can reach Submit.

## Mero (camera framing and hook) — DROPPED

> **Dropped (2026-12-20).** Everything below about the Contact cat (camera pin, stack placement, the `:has()` success hook, `sit-love`) was built and then removed by the owner's decision. Only the shot itself is kept, for framing the sill and keeping the hero cat out of frame. Kept as history.

**Shot.** I computed this with `sceneView` + `defaultFree` for the new box `[1960, 560, 300, 480]`, across 1024×640, 1024×768, 1280×720, 1280×800, 1366×768, 1440×900, 1536×864, 1680×1050, 1920×1080, 1920×1200, 2560×1440 and 1280×1024:
- sill top **238–455px** below the viewport top (target ≥ 200);
- her visible top **137–196px**, i.e. ≥ 63px under the 74px header (target ≥ 24);
- **hero cat out of shot at every size**;
- envelope right edge ≥ 227px clear of the panel;
- pet hit area ≥ 65×93px.

The current box `[1940,610,260,500]` gives sill 181–309px but her top at **61–83px**, which is under the header, and the hero cat is in shot at 6 of these sizes.

Known gap: 3440×1440 ultrawide still shows the keyboard corner because `clampView` holds the world edge. That matches the existing behaviour, and the hand-off still keeps one cat on screen. The scratch script is at `/tmp/claude-1000/s/288243698667/scratchpad/m8/sill.test.ts`; promote its checks into `world.test.ts`.

**Camera.** `<SceneCat place="contact" layout="camera">` is pinned like the Projects and About cats. `catWindows` swaps her with the hero cat. The blink period is already 6.6s.

**Stack.** Inside a `.contact__vignette` wrapper (`position: relative; container-type: inline-size`), put the stack instance at world→vignette coordinates:
- `--cu: calc(100cqw / 400)`
- left `(1965 − 1830)/400 = 33.75%`
- base `(690.3 − 600)/360 = 25.1%` from the top

The vignette keeps the crop's aspect ratio, so `slice` never crops. That gives about 66px at 375 wide and grows with the vignette, always sitting on the drawn sill. The hit area must stay at least 44×44px; it measures about 52×60 at 375.

**Success hook: `:has()` instead of setting `data-cat-mood` from script.** Rule: `.scene--contact:has(.contact-card[data-state="sent"]) .scene-cat:not([data-petted])` shows the `[data-role~="pet"]` layer (`sit-love`), hides the others and stops the blink. Under no-preference motion, the squash plays once. Why:
- it also works after a no-JS POST;
- there is no imperative DOM to clean up when Activity hides the route.

`/quick` has no cat. Update SPEC §2.5's "hook" row to match.

---

## Step-7 seam (DB + admin without rewriting)

```ts
// lib/contact/process.ts
export interface ContactStore {
  record(msg: ContactMessage, status: "received" | "spam"): Promise<{ id: string }>;
  markDelivered(id: string, outcome: { ok: true; emailId: string } | { ok: false; kind: string }): Promise<void>;
}
```

Step 7:
- adds `lib/db/contact-store.ts` (Supabase, service key, `server-only`) and `dbLimiter` (on `contact_attempt`), and passes both into `processContact` in `action.ts`;
- ~~changes the rule: saved means success even if the email fails~~ (reversed in review, 2026-12-20: `sent` only when the email went out; a saved message whose email failed is kept as `failed` and the visitor sees the direct-email fallback. Revisit once the admin list exists);
- logs spam with status `spam` instead of only `console.warn`.

The UI, schema and tests do not change.

**Done in step 7** (`lib/db/contact-store.ts`, `lib/db/rate-limiter.ts`, wired in `action.ts`):
- On only with `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` + `CONTACT_HASH_SALT`, and only in `live` / `unconfigured` mode (pretend never writes the DB). Otherwise exactly the step-8 behaviour.
- `contactStore({ ip, userAgent }, { salt })` is made per request, so the interface above is unchanged. `ip_hash` = HMAC-SHA256(key = salt, data = ipKey(ip)), hex; no salt → no DB for contact. The row id is a `randomUUID()` made in the app (insert with `return=minimal`, nothing read back). `user_agent` is cut to 512 code points.
- Honeypot hits are not stored. Fast fills are stored as `spam`, or `received` when there is no deliverer.
- `markDelivered` sets `sent` + `resend_id` or `failed` + `error_kind`. A `spam` row keeps `spam` only when its email went out; a failed email always makes it `failed`. A `markDelivered` failure is logged (message only).
- `ip_hash` is taken over IPv4 as is, IPv6 cut to its /64 (`ipKey`), IPv4-mapped IPv6 as plain IPv4.
- `dbLimiter` calls `contact_rate_hit` (5 per IP, 30 overall, 10 min). Any DB failure → the per-instance memory limiter decides (never block people because the DB is down). On a timeout or network failure it also sets `dbDown`, and `processContact` skips `record` / `markDelivered` for that request (~3 s lost, not 9).
- `contact_rate_hit` (migration `20261221100000_rate_allowed.sql`): per IP counts every attempt; the global cap counts only allowed attempts (`contact_attempt.allowed`), so blocked noise cannot lock everyone out.
- Unconfigured production (no Resend key) + DB: the message is saved and marked `failed` (`error_kind` `unconfigured`); the visitor still sees `error/unconfigured`.

**Data model for the database expert:**
- `contact_message` (RLS on, no public access):
  - `id uuid pk`, `created_at timestamptz default now()`
  - `name text`, `email text`, `message text` (checks matching `LIMITS`)
  - `status text check in ('received','sent','failed','spam')`
  - `resend_id text null`, `error_kind text null`
  - `ip_hash text` (HMAC-SHA256, key `CONTACT_HASH_SALT`; never store the raw IP)
  - `user_agent text null`, `read_at timestamptz null` (for the admin view)
- `contact_attempt`: `ip_hash text`, `created_at timestamptz`, `allowed boolean` (added in `20261221100000_rate_allowed.sql`), index `(ip_hash, created_at)`. Rows older than 1 day are purged.
- Admin (`/admin`, GitHub login): a list of `contact_message` ordered by date, newest first, with a mark-read action.

---

## Build order (each step testable on its own)

1. **Spike (≈30 min, do first).** Build a minimal `useActionState(sendContact, init, "/#contact")` form in the room. Run `next build && next start` with JS off. Check that the POST response renders the returned state under cacheComponents and lands on `#contact`. If it does not, use the fallback: on success `redirect("/contact/sent")` (a 303 with JS off) to a small static page, and inline errors with JS only.
2. `lib/contact/*` (schema, spam, rate-limit, config, deliver, process) with unit tests. No UI.
3. `action.ts` + `ContactCard`/`ContactForm`/`ContactBoundary`, unstyled, on **/quick** first (the simplest page). Check JS on and off.
4. `ContactScene` + `ContactLinks` + `contact.css` in the room, **stack and reduced** layouts, card flip, all states.
5. Camera: `world.ts` box, the framing test, `room.css` contact hold, `RoomMotion.settledRange` for the last scene, SceneCat contact (camera + vignette stack), the `:has()` mood, the `cats.test.ts` update.
6. `/quick` plain copy pass; DESIGN/PLAN/SPEC/README/MY_GUIDE; `.env.example`.
7. `suite-m8.cjs` browser checks; `code-reviewer`; `design-reviewer` + `qa-tester` at 1440/768/375.
8. Owner: Resend + Vercel env + WAF rule, then a production smoke test.

---

## Test plan

**Unit (vitest):**
- `schema.test.ts`: trimming; min/max per field; bad emails; CR/LF stripped from name; error text per rule; echoed values truncated; the same results from `FormData` and from a plain object.
- `spam.test.ts`: honeypot filled; elapsed 0/2999/3000; missing or garbage elapsed counts as ok.
- `rate-limit.test.ts`: injected clock; 5 pass then the 6th is blocked; the window slides; the global cap; separate keys.
- `config.test.ts`: key set → live; no key + `VERCEL_ENV=production` → unconfigured; preview, development or unset → pretend; default `to`/`from`.
- `deliver.test.ts` (`vi.stubGlobal("fetch")`):
  - exact URL and method; `Authorization`, `User-Agent`, `Idempotency-Key` stable for the same input;
  - JSON body (`reply_to` = visitor, `text` only, subject has no newlines);
  - 200 → `{ ok, id }`; 403 → rejected; 429 → quota; 500 → upstream; throw → upstream; abort → timeout.
- `process.test.ts` (fake dependencies):
  - invalid → `invalid` + values, deliverer not called;
  - honeypot → `sent`, not delivered; too fast → delivered flagged `maybeSpam` (store status `spam`);
  - limited → `error/limited`;
  - pretend → `sent dev`;
  - unconfigured → `error/unconfigured`;
  - delivery fails → `error/failed`;
  - a fake `store` is called **before** `deliver` (pins the step-7 order);
  - `n` increments.
- `cats.test.ts` (as built, after the cat was dropped): no `contact` place; the hero cat's window covers Contact; at every `SIZES` entry the sill ≥ 200px, `boxOut(HERO_CAT_BOX)` true at the settled view, the envelope on screen and left of the free area's right edge. (Originally: her visible top ≥ HEADER_PX + 24, envelope + cat left of the free area's right edge minus `GAP`, hit area ≥ 44px; the hand-off test includes the contact cat.

**Browser (`/home/minimystical/Development/.portfolio-qa/suite-m8.cjs`, wired like suite-m9; run against local `next start` without a key, i.e. pretend mode):**
1. Camera at 1024×640, 1280×720, 1440×900, 1920×1080, settled on Contact: no place-cat in Contact (no `.scene-cat`, no pet button), and the hero cat is out of frame. (As planned: the Contact cat pinned on the sill; dropped.)
2. The pill opens the card in place (`details[open]`, summary expanded), and focus is on Name.
3. Empty submit: 3 errors, `aria-invalid` on all three, `aria-describedby` resolves to visible error text, focus on Name, **no** POST in the network log.
4. Valid submit after 3.5s: "Sending…" seen, button `aria-disabled`, then the card shows `data-state="sent"`, focus is on the note, the dev note is visible, and there are no console errors. (The sit-love check went with the cat.)
5. Honeypot (`hp_x91`) filled through `evaluate` → silent `sent`, not delivered. Submitting under 3s → still delivered (dev note), flagged `[maybe spam]` server-side. Paste, wait 3.4s, send → the POSTed `elapsed` ≥ 3400 (stamped on submit). A thrown send → the fallback card; "Try again" brings the typed text back.
6. Rate limit: 6 valid submits → the 6th shows the "a lot of letters" message (single local instance).
7. **JS off** at 1440 and 375: the summary opens the card; a native-invalid submit is blocked; with `form.noValidate = true` an invalid POST comes back with server errors and the typed values kept; a valid POST lands on `/#contact` with the success note and the cat's `sit-love` (stack).
8. Reduced motion: the flip transition is ≤ 150ms; the form works.
9. Stack 375/768: the sill vignette shows with no cat, fields are 48px tall, no horizontal overflow.
10. Keyboard order: pill → fields → Send → links → pet button last. Tabbing to Send in camera mode at 1024×640 keeps Send in view (the `settledRange` fix).
11. `/quick`: the form is present; the existing chess-word check still passes; a no-JS POST lands on `/quick#q-contact`.
12. Navigate to `/work/<slug>` and back: no duplicate ids in the document (Activity).
13. `VERCEL_ENV=production next start` with no key: submit shows the "email me directly" card with a mailto link.

---

## Risks

1. **No-JS form state under cacheComponents/PPR is not verified in the docs.** Mitigation: build step 1 spike, with the 303-redirect fallback ready.
2. **Resend's test sender only delivers to the account owner.** If the Resend account uses another email, every send is a 403 and the visitor sees the "email me directly" card. Mitigation: owner step 1; the 403 is logged with its meaning.
3. **Gmail may file `onboarding@resend.dev` mail as spam.** Mitigation: a Gmail filter. Long term: a verified own domain and `CONTACT_FROM_EMAIL`.
4. **The limiter is weak without the WAF rule.** Mitigation: the WAF rule, the Resend 100/day cap and the global in-memory cap; step 7 adds the DB limiter. Note: the WAF rule counts every POST to `/` and `/quick`, so any future action on those pages shares the budget.
5. **Deploy skew ("Failed to find Server Action") or a WAF 429 with JS on makes the action throw.** Mitigation: `ContactBoundary` shows the fallback card.
6. **React 19 resets the form after an action**, which would wipe typed text after an error. Mitigation: echoed `values` as `defaultValue`.
7. **Activity keeps the hidden route in the DOM.** Mitigation: `useId` ids. A finished "sent" card stays sent on Back; "Write another" resets it, which is intended.
8. **Camera focus scroll fights the taller panel.** Mitigation: the `settledRange` change for the last scene.
9. **Personal data in logs.** Full message only in local development; previews log metadata only; nothing in production except error kinds.
10. **Email header injection or HTML in the message.** Mitigation: CR/LF stripped from name/subject; a text-only body sent as JSON.

---

## What the owner must do by hand (plain steps)

1. Go to **resend.com** and sign up **with `abhishekonwork33@gmail.com`**. It must be this exact address: the free test sender can only send to the account's own email. Confirm the sign-up email.
2. In Resend, open **API Keys → Create API Key**. Name it `portfolio`, set permission **Sending access**. Copy the key (it starts with `re_`). It is shown only once.
3. In **Vercel → your project → Settings → Environment Variables**, add `RESEND_API_KEY` = the key. Tick **Production** only, and mark it **Sensitive**. (Optional: `CONTACT_TO_EMAIL` = `abhishekonwork33@gmail.com`. If you skip it, the site email is used.)
4. **Redeploy production.** New env vars only apply to new deployments: Deployments → latest → Redeploy.
5. In **Vercel → your project → Firewall → Configure → New Rule**:
   - Name: "Contact rate limit".
   - If: *Request Method* equals `POST` **and** *Request Path* equals `/`. Add an **OR** group: Method `POST` and Path `/study`. (Until 2026-12 the room was at `/` and the plain page at `/quick`; `/quick` now only redirects, so it gets no POSTs.)
   - Then: **Rate Limit**, Fixed Window, **600 seconds**, **5 requests**, key **IP**, action **429**.
   - Save → **Review Changes → Publish**.
6. Test it: open the live site, send yourself a message, and check Gmail, including the **Spam** folder. If it is in Spam, mark it "Not spam" and create a Gmail filter for `onboarding@resend.dev` set to "Never send it to Spam".
7. Optional, to try a real send on your computer: put `RESEND_API_KEY=…` in `.env.local`. It is ignored by git; never commit it.
8. Later, if you buy a domain: verify it in Resend (Domains → Add Domain → add the DNS records), then set `CONTACT_FROM_EMAIL` to something like `Portfolio <hello@yourdomain>` in Vercel and redeploy.

Sources:
- [Resend: Send email API](https://resend.com/docs/api-reference/emails/send-email)
- [Resend: 403 error using resend.dev domain](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain)
- [Resend: Errors](https://resend.com/docs/api-reference/errors)
- [Resend: API introduction (User-Agent, rate limit)](https://resend.com/docs/api-reference/introduction)
- [Resend: Account quotas and limits](https://resend.com/docs/knowledge-base/account-quotas-and-limits)
- [Vercel WAF Rate Limiting](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting)
- [Vercel WAF usage and pricing](https://vercel.com/docs/vercel-firewall/vercel-waf/usage-and-pricing)
