# Step 7 Admin (`/admin`) design for The Midnight Study

This is the full design, ready to save as `design/m7/ADMIN.md`. I read everything in `/home/minimystical/Development/Portfolio-wt/step7-data` and edited nothing. Next.js facts cite `node_modules/next/dist/docs/...`; Supabase facts come from the current Supabase docs and the `supabase/auth-js` source.

---

## 1. Summary

- **One page.** `/admin` is a single dynamic page with two small auth route handlers and four Server Actions. The public site keeps no admin code and stays prerendered.
- **Login.** Supabase Auth, GitHub provider, PKCE. It is done with plain `fetch` against the Auth REST API (`/auth/v1/authorize`, `/token?grant_type=pkce`, `/token?grant_type=refresh_token`, `/logout`). No new dependency.
- **Session.** The tokens live in two HttpOnly cookies scoped to `Path=/admin`. The `proxy.ts` gets an `/admin` branch that only refreshes an expiring token and adds noindex and anti-framing headers. It never decides who is admin.
- **Admin check.** Every render and every Server Action asks the database with the user's own token: `POST /rest/v1/rpc/am_i_admin` with the anon/publishable key plus `Authorization: Bearer <access token>`. `private.admin` stays the only source of truth.
- **Data.** Messages and Reading are read and written with the **user's token**, so RLS is a second lock behind the app check. Chess refresh and the status panel use the **service role**, only after the admin check passes, because `live_snapshot` has no grants for `authenticated`.
- **Cache.** Saving Reading calls `updateTag("live:reading")`. Refresh Chess.com runs `loadChessRapid()` directly, which fetches and writes the snapshot, then calls `updateTag("live:chesscom")`.

### Why plain fetch and not supabase-js / @supabase/ssr

- **For @supabase/ssr:** it is Supabase's official Next.js path. It handles cookie chunking, the PKCE verifier and refresh races.
- **Against it:**
  - It adds `@supabase/supabase-js` plus `@supabase/ssr`, which bring auth-js, postgrest-js, realtime-js, storage-js and functions-js. We would use about 5% of that.
  - Its cookies are readable by browser JavaScript by default, because they are designed for a browser client too. We want HttpOnly.
  - We already have a tested fetch PostgREST client (`lib/db/rest.ts`).
- **What we actually need:** four server-side HTTP calls, all with stable `/auth/v1` paths (checked in auth-js `GoTrueClient.ts` and `GoTrueAdminApi.ts`).
- **Verdict:** plain fetch, about 200 lines plus tests. The cost is that we own refresh and cookie correctness. Unit tests (section 12) cover it.

---

## 2. Routes and files

```
app/admin/
  layout.tsx            metadata { robots: { index:false, follow:false, nocache:true }, title:"Admin" }; plain night shell
  page.tsx              export const instant = false; static header + <Suspense><AdminGate/></Suspense>
  _components/          (private folder, not routable)
    AdminGate.tsx       server: getAdmin() → one of SignInCard | NotAllowed | Off | ErrorCard | Dashboard
    SignInCard.tsx      server: <a href="/admin/auth/login">Sign in with GitHub</a> + ?e= message
    Dashboard.tsx       server: Promise.all(messages, reading, status) → sections
    Messages.tsx        server: tabs (links) Inbox | Spam, list, "Older" link
    MessageItem.tsx     server: <article> + <details> body + mark read/unread <form>
    ReadingForm.tsx     'use client': useActionState(saveReadingAction)
    ChessRefresh.tsx    'use client': useActionState(refreshChessAction) + useFormStatus
    StatusPanel.tsx     server: <dl> of config / Chess.com / reading / contact mode
    SignOut.tsx         server: <form action={signOutAction}><button>Sign out</button></form>
  auth/login/route.ts     GET  start PKCE → 303 to Supabase authorize
  auth/callback/route.ts  GET  exchange code → admin check → set cookies → 303 /admin

lib/admin/                (all `import "server-only"` except the pure helpers noted)
  config.ts         authConfig(env?) → { url, anonKey } | null     (SUPABASE_URL + SUPABASE_ANON_KEY)
  pkce.ts           (pure) newVerifier(): string; challengeOf(v): Promise<string>   // S256 base64url
  gotrue.ts         authorizeUrl(cfg, {redirectTo, challenge}): string
                    exchangeCode(cfg, code, verifier): Promise<AuthResult<Session>>
                    refresh(cfg, refreshToken): Promise<AuthResult<Session>>
                    logout(cfg, accessToken, scope="local"): Promise<AuthResult<void>>
                    Session = { accessToken, refreshToken, expiresIn }  (zod-validated)
                    AuthResult like DbResult: never throws, never logs, 3 s timeout, kind only
  cookies.ts        (pure) names(secure), sessionCookieOptions, pkceCookieOptions, jwtExp(token): number|null
  proxy-session.ts  adminProxy(request, deps?) → NextResponse      (refresh + headers)
  session.ts        getAdmin = React.cache(async (): Promise<AdminCheck>)
                    requireAdmin(): Promise<string /* access token */>  // redirect("/admin") otherwise
  data.ts           listMessages(token, {view, before}), setRead(token, id, read),
                    getReadingRow(token), saveReading(token, input), getStatus()  (service role)
  reading-form.ts   (pure) parseReadingForm(fd) → { ok, data } | { ok:false, errors, values }
  actions.ts        "use server": markReadAction, saveReadingAction, refreshChessAction, signOutAction

lib/db/rest.ts      extended (see §7)
proxy.ts            matcher + "/admin", "/admin/:path*"; branch to adminProxy
supabase/migrations/20261221090000_admin_session_check.sql   (recommended hardening, §6)
```

`AdminCheck = {state:"off"} | {state:"signed-out", e?} | {state:"not-admin"} | {state:"error", why:"refresh"|"db"} | {state:"admin", token}`

Notes:
- The root layout (`app/layout.tsx`) is minimal: fonts and globals only. So `/admin` sits directly under it. No route group is needed.
- Reading `cookies()` must happen inside `<Suspense>` with Cache Components, or the build fails (`docs/app/api-reference/functions/cookies.md` "Good to know"; `docs/app/guides/authentication-with-cache-components.md` Step 2).
- `export const instant = false` exempts the page from instant-navigation validation because it renders per request (`docs/messages/blocking-prerender-runtime.md` "Allow blocking route").
- Do not use `"use cache: private"` for the admin check. After a mutation we want fresh data, not a five-minute stale value.
- **Never call `redirect()` inside the streamed body.** Once streaming starts the HTTP status cannot change. Render the sign-in or not-allowed card inline instead. Redirects only happen in route handlers and Server Actions.

---

## 3. Auth flow, step by step

```
Owner browser            Next (/admin...)                     Supabase Auth            GitHub
1 GET /admin  ─────────► page: no session → SignInCard
2 click "Sign in" GET /admin/auth/login
                         verifier = 56 random bytes → hex (112 chars, RFC 7636 charset)
                         challenge = base64url(SHA-256(verifier))
                         Set-Cookie ms_admin_pkce=<verifier> (10 min, Path=/admin/auth)
                         303 → {SUPABASE_URL}/auth/v1/authorize?provider=github
                               &redirect_to={origin}/admin/auth/callback
                               &code_challenge=…&code_challenge_method=s256
3                        ───────────────────────────────────► 302 → github.com/login/oauth/authorize
4                                                                                      user approves
5                                                    ◄── /auth/v1/callback (Supabase records identity)
6 ◄──────────────────────────────────────────────── 302 → /admin/auth/callback?code=…  (or ?error=…)
7 GET /admin/auth/callback
                         read + DELETE ms_admin_pkce cookie (missing → /admin?e=expired)
                         ?error=access_denied → /admin?e=denied
                         POST /auth/v1/token?grant_type=pkce {auth_code, code_verifier}
                               headers: apikey=<anon>          → {access_token, refresh_token, expires_in, user}
                         POST /rest/v1/rpc/am_i_admin  apikey=<anon>, Authorization: Bearer <access_token>
                           false → POST /auth/v1/logout?scope=local (revoke) → 303 /admin?e=not-admin (no cookies)
                           true  → Set-Cookie ms_admin_at, ms_admin_rt → 303 /admin
8 GET /admin  ─────────► proxy: token fresh → pass; page: am_i_admin(token) = true → Dashboard
```

- `code_challenge_method=s256` is lowercase in auth-js `getCodeChallengeAndMethod`.
- The auth code lasts 5 minutes, works once, and must be exchanged in the same browser (Supabase "PKCE flow" doc). That is why the verifier cookie has a 10-minute lifetime.
- **Login CSRF** (an attacker's code injected into the owner's browser) fails because the code is bound to the owner's verifier cookie. No separate `state` is needed; Supabase handles GitHub's `state` itself.
- `redirect_to` is built from `request.nextUrl.origin`. A spoofed Host header is harmless because Supabase only redirects to allow-listed URLs. There is no `next=` parameter, so there is no open redirect.
- `?e=` values come from a fixed set: `config | denied | expired | not-admin | network | signed-out`. Each maps to fixed text. Supabase's `error_description` is never shown.
- **Refresh:** see the proxy in §4.
- **Sign out (`signOutAction`):**
  1. `requireAdmin` is not needed, only the cookie.
  2. `POST /auth/v1/logout?scope=local` with the Bearer token. Errors are ignored.
  3. Delete all three cookies.
  4. `redirect("/admin?e=signed-out")`.
  - `scope=local` ends this device's session only. Use `global` if you prefer "sign out everywhere".

---

## 4. Session storage (cookies)

`secure = process.env.VERCEL === "1"`. Vercel is always HTTPS. Locally (`next dev` / `next start` over http) the names have no prefix and no `Secure` flag. The rule is decided by env, so the reader and the writer always agree on the name.

| Name (Vercel / local) | Value | HttpOnly | Secure | SameSite | Path | Max-Age |
|---|---|---|---|---|---|---|
| `__Secure-ms_admin_at` / `ms_admin_at` | Supabase access token (JWT) | yes | yes / no | Lax | `/admin` | `expires_in` (3600 s by default) |
| `__Secure-ms_admin_rt` / `ms_admin_rt` | refresh token | yes | yes / no | Lax | `/admin` | 7 days, rolling (reset on each refresh) |
| `__Secure-ms_admin_pkce` / `ms_admin_pkce` | PKCE verifier | yes | yes / no | Lax | `/admin/auth` | 600 s; deleted in the callback |

Why these choices:
- **`Path=/admin`.** The cookies never travel with public page requests. Server Actions POST to the page that uses them (`/admin`), so they are covered (`docs/app/api-reference/file-conventions/proxy.md` "Execution order" note).
- **`__Secure-` and not `__Host-`.** `__Host-` forces `Path=/`.
- **Lax and not Strict.** The callback arrives through a cross-site redirect chain from `supabase.co`, and Strict cookies can be withheld there. Mutations are protected anyway: Server Actions are POST-only and Next compares Origin with Host (`docs/app/guides/data-security.md` "Allowed origins").
- **Size guard.** The access token is about 1–2 KB because it carries GitHub user_metadata. If it is over 3,800 bytes, refuse with `e=network` and log `"token too large"`. A browser silently drops cookies over 4 KB.
- **Token lifetimes.** Supabase refresh tokens never expire but work once, with a 10 s reuse window (Supabase "User sessions" doc). Our 7-day rolling cookie is the real limit.

### `adminProxy` (in `proxy.ts`, Node runtime by default)

Steps, for every `/admin` and `/admin/:path*` request (including Server Action POSTs):

1. Always set these response headers:
   - `X-Robots-Tag: noindex, nofollow`
   - `Content-Security-Policy: frame-ancestors 'none'`
   - `Referrer-Policy: no-referrer`
   - `Cache-Control: private, no-store`
2. Skip refresh for `/admin/auth/*`.
3. If the `rt` cookie exists and (the `at` cookie is missing, or `jwtExp(at) - now < 120 s`), then call `refresh(cfg, rt)`:
   - **ok:** set the new `at` and `rt` on the response. Also call `request.cookies.set(at…)` and return `NextResponse.next({ request: { headers: request.headers } })`, so this same render sees the new token (`proxy.md` "Setting Headers", "Using Cookies").
   - **http 400/401** (revoked or reused): delete both cookies on the response and on the request. The page then shows sign-in.
   - **timeout or network:** pass through unchanged. The page shows "Couldn't refresh your session. Reload."
4. `jwtExp` decodes the payload without checking the signature. It is used **only for timing**. Supabase checks the signature on every real call.

---

## 5. How each request proves admin

```
getAdmin() (React.cache, once per request):
  authConfig() null                         → off
  no at cookie: rt cookie? → error("refresh") : signed-out
  dbRpc("am_i_admin", {}, { as: { token: at } })
     ok && data === true                    → admin { token }
     ok && false                            → not-admin
     http 401 (expired/invalid JWT)         → signed-out
     other failure                          → error("db")
requireAdmin() (Server Actions): getAdmin(); state !== "admin" → redirect("/admin"); return token
```

- **Proxy is not trusted for admin.** Every Server Action calls `requireAdmin()` itself. The docs warn that matcher changes silently drop proxy coverage (`proxy.md` lines 251–253; `docs/app/guides/authentication.md` "Server Actions").
- **Why not the service role for the gate?** The service role skips RLS and cannot tell who is calling. Only the user's JWT lets `private.is_admin()` see `auth.uid()`.
- **Cost.** One RPC round trip per page view or action, about 50–150 ms.

---

## 6. Recommended hardening migration (for database-expert)

**Problem:** Supabase sign-out deletes the session row, but the access token stays valid until it expires. PostgREST only checks the signature and `exp`. A copied token would still pass `am_i_admin` for up to 1 hour.

**Fix:** `20261221090000_admin_session_check.sql` does `create or replace function private.is_admin()` with the same body plus a session check:

```sql
and exists (select 1 from auth.sessions s
            where s.id = nullif(auth.jwt() ->> 'session_id', '')::uuid
              and s.user_id = (select auth.uid()))
```

After this, signing out ends access at once, for both the gate and RLS. Add these to `supabase/tests/rls.test.sql`:
- An admin JWT whose session row was deleted gets `false`.
- An admin can PATCH `reading` without sending `id`.

---

## 7. Data access per feature

Extend `lib/db/rest.ts`. Keep its rules: explicit columns, 3 s timeout, never throws, never reads error bodies, never logs values.
- `DbDeps.as?: { token: string }` switches to **user mode**:
  - `readConfig` (`rest.ts:42`) then needs `SUPABASE_ANON_KEY` instead of the service key.
  - Headers become `apikey: <anon/publishable>` plus `authorization: Bearer <token>`, replacing `authHeaders` (`rest.ts:62`).
  - The new `sb_publishable_` keys go only in `apikey`, as the current comment already notes.
- `call` (`rest.ts:75`) also allows `"PATCH"`.
- `dbSelect` gains `order?: { column, dir: "asc"|"desc" }` and `filters?: Array<[column, "eq"|"neq"|"lt"|"is", string|number]>` (`is` only `null`). Same identifier checks.
- New `dbUpdate(table, values, { filters, returning: string[] })`: `PATCH /table?<filters>&select=<returning>` with `Prefer: return=representation`. Returns rows, so "0 rows" can be detected; RLS hides blocked rows instead of failing.

| Feature | Call | Key |
|---|---|---|
| Gate | `rpc/am_i_admin` | user token |
| Messages list | `GET contact_message?select=id,created_at,name,email,message,status,error_kind,read_at&status=neq.spam` (Spam tab: `eq.spam`) `&order=created_at.desc&limit=50` plus `&created_at=lt.<iso>` for "Older" | user token (RLS `contact_message_admin_select`) |
| Mark read / unread | `PATCH contact_message?id=eq.<uuid>` `{read_at: now ISO \| null}`, `select=id`; 0 rows → "not found" | user token (only `update (read_at)` is granted) |
| Reading prefill | `GET reading?select=title,author,page,total_pages,note,updated_at&id=eq.1`; no row → prefill from `fallbackReading()` | user token |
| Reading save | **PATCH then INSERT**: `PATCH reading?id=eq.1` (no `id` in the body), `select=id`; if 0 rows → `POST reading` `{id:1,…}`, `return=minimal` | user token |
| Chess refresh | `loadChessRapid()` (`lib/live/chesscom.ts:114`): Chess.com, then `live_snapshot` put/fail | service role (default store) |
| Status | `GET live_snapshot?select=key,fetched_at,checked_at,ok,error&key=eq.chesscom` + `dbConfigured()` + `authConfig()` + `contactConfig().mode` | service role |

Notes:
- **Reading save does not use upsert.** README §"Reading (admin)" says to upsert. But PostgREST's merge-duplicates builds `ON CONFLICT DO UPDATE SET <every payload column>`, which very likely includes `id`. `authenticated` has no `update(id)` grant (migration lines 371–373), so the upsert would fail with permission denied. PATCH-then-INSERT avoids the question. Update the README line to match.
- The form leaves `isbn` alone, because PATCH only touches the columns it sends.
- **Reading validation** happens before any DB call. `parseReadingForm` trims the strings, does `Number()` on page and pages, then runs `readingSchema.safeParse({title, author, page, pages, note, placeholder:false})` (`lib/content/schemas.ts:100`). It counts UTF-16 units, as `reading-source.ts:28` requires. `pages` is mapped to `total_pages`. Field errors come back to the form.
- Message `id` is checked with `z.uuid()`. The view is checked with `z.enum(["inbox","spam"])` and `before` with `z.iso.datetime()`. Bad values fall back to the defaults.
- `live_snapshot.error` is only ever `"upstream <kind>"`. Showing it to the verified admin is fine. The migration comment means "never to visitors", and this page is server-rendered for the admin only.

---

## 8. Cache invalidation

- **`saveReadingAction`:** on success, `updateTag(READING_CACHE_TAG)` (`lib/db/reading.ts`).
  - The next request to `/` or `/quick` waits for fresh data instead of getting stale content.
  - Next also re-renders `/admin` in the action response (`docs/app/api-reference/functions/updateTag.md` "Client cache behavior").
- **`refreshChessAction`:**
  1. `const live = await loadChessRapid()`. This fetches Chess.com now and writes the snapshot, so the status panel shows the result even if nobody visits `/`.
  2. `updateTag(CHESS_CACHE_TAG)`.
  3. Return `{ state: live.state, reason? }`.
  - Trade-off: the next visitor to `/` re-fetches Chess.com once, a second call that takes under 1 s normally and 6 s at worst. To avoid any visitor waiting, `revalidateTag(CHESS_CACHE_TAG, "max")` would serve stale content once instead (`revalidateTag.md`). I recommend `updateTag`, because the owner expects to see the new rating straight away.
- `updateTag` can only be called in Server Actions (`updateTag.md`). That matches this design: there are no route handlers for mutations.
- On Vercel, tag invalidation reaches every instance. A self-hosted multi-instance setup would need `cacheHandlers` tag coordination (`docs/app/api-reference/config/next-config-js/cacheHandlers.md` "Distributed Tag Coordination"). Not needed here.
- Mark read changes no public cache. Its action calls `refresh()` (or just `redirect("/admin?…")`, keeping the view and `before` from hidden inputs) so the list re-renders.

---

## 9. No-JS behaviour

Everything works without JavaScript:
- **Sign in:** a plain link to a GET route.
- **Tabs and "Older":** links with `?view=` and `&before=`.
- **Message body:** inside `<details>`.
- **Mark read/unread, Sign out:** plain `<form action={serverAction}>` with hidden `id`, `read`, `view` and `before`. The action redirects back to the same view.
- **Reading form and Chess button:** `useActionState`. This is the same progressive-enhancement pattern the contact form already uses (`lib/contact/action.ts`). Without JS the page is POSTed and re-rendered with the state. With JS you also get a live character counter for the note and a disabled button while the action runs.

---

## 10. UI and accessibility (on-brand, plain)

**Look:**
- Night-900 page, cream-100 text, amber-400 links (underlined), paper cards (cream-100 with ink-900 text) for each message and for the Reading form. Same tokens and fonts as `app/globals.css`: Fraunces h1, Instrument Sans body, Plex Mono for times and ids.
- No room art and no motion.

**Structure:**
- Skip link (`components/chrome/SkipLink`).
- `<header>` with an `<h1>` ("The study, after hours") and Sign out.
- `<main>` with an `<h2>` section each: Messages, Currently reading, Chess.com, Status.

**Unread marker:**
- Visible text "Unread" in an amber-800-on-cream pill, plus an aria-hidden dot, so it is never colour only.
- Unread cards also get a thicker ink left border.

**Labels and controls:**
- Message buttons name the sender: "Mark message from Asha as read".
- Tabs use `aria-current="page"`.
- Inbox and spam counts are text: "3 unread of the latest 50". The spam tab notes "Spam is deleted after 30 days."

**Form:**
- Visible `<label>`s, `maxLength` and `min` attributes matching the schema.
- Errors linked to fields with `aria-describedby` and `aria-invalid`, plus an error summary with `role="alert"`. Success shows "Saved. The site shows it now." in an `aria-live="polite"` region.

**Basics:**
- `<time dateTime>` for every date. Text is absolute (UTC) plus relative "3h ago" via `formatAge` (`lib/live/snapshot.ts`). All rendered on the server, so there is no hydration mismatch.
- Focus ring is amber (the site style). Hit targets are at least 44 px.

**Safety:** message text is untrusted. Render it as text only (`white-space: pre-wrap`), never `dangerouslySetInnerHTML`. The reply link is `mailto:` with an encoded subject.

---

## 11. Error states

| Situation | What the owner sees |
|---|---|
| `SUPABASE_URL` or `SUPABASE_ANON_KEY` missing (previews, local without env) | "Admin is off: the database isn't set up here." No sign-in button. `/admin/auth/login` → 303 `/admin?e=config` |
| GitHub cancelled | "Sign-in was cancelled." |
| Verifier cookie missing or old, or code exchange 4xx | "That sign-in link expired. Try again." |
| Signed in as another GitHub account | "This account isn't the owner." (session revoked, no cookies) |
| Supabase down or timeout | "Couldn't reach the database. Reload in a minute." (page shell still renders) |
| Refresh failed (network) | "Couldn't refresh your session. Reload." |
| Messages or status query fails | That section alone shows "Couldn't load messages" with a reload link (`Promise.allSettled`) |
| Reading invalid | Per-field messages: "Note: at most 240 characters", "Page can't be past the last page" |
| Reading save DB failure | "Not saved: the database refused it." Form keeps the values |
| Chess refresh | "Live: 1234 Rapid" / "Chess.com didn't answer (timeout); kept the last good value from 3h ago" / "No data yet" |
| Service role missing (anon set) | Status: "Service key missing: Chess snapshots and Reading on the site use the fallback." Chess button disabled with that reason |

---

## 12. Test plan

### Unit tests (Vitest, `lib/admin/*.test.ts`, `test/proxy.test.ts`)

Keep the logic in pure functions, as `processContact` does, so it can be tested without Next.

- **`pkce`**
  - RFC 7636 Appendix B: verifier `dBjftJeZ4CVP-mJ0kTdgsKxsQOvSVZ5oiqDjoIKxgHQ` gives challenge `E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM`.
  - Verifier length is 43–128 and uses only the allowed characters.
- **`gotrue`** (fake fetch)
  - The authorize URL has `provider=github`, an encoded `redirect_to`, `code_challenge` and `code_challenge_method=s256`.
  - The exchange posts `grant_type=pkce` with `{auth_code, code_verifier}` and the `apikey` header.
  - Refresh posts `grant_type=refresh_token` with `{refresh_token}`.
  - Logout posts `/logout?scope=local` with Bearer.
  - 400 → `http`, abort → `timeout`, bad JSON → `shape`.
  - Results never contain tokens.
- **`cookies`**
  - Names depend on `VERCEL`, and the flags are as in §4.
  - `jwtExp` returns null on a malformed token.
- **`adminProxy`**
  - No cookies: passes through and sets the four headers.
  - Fresh token: no fetch.
  - Near expiry: one refresh, both Set-Cookies, and the request Cookie header updated.
  - 400: both cookies cleared.
  - Network error: unchanged.
  - `/admin/auth/*`: skipped.
  - `/work` routing is unchanged.
- **`getAdmin`**
  - Covers each `AdminCheck` state: RPC returns true, false, 401 or 500; anon key missing; only `rt` present.
- **`rest.ts`**
  - User-mode headers.
  - `dbUpdate` builds a PATCH URL with `Prefer: return=representation`.
  - `order` and `filters` encoding.
  - Identifier rejection.
  - The service mode is unchanged.
- **`data` / `reading-form`**
  - `pages` becomes `total_pages`.
  - PATCH returning 0 rows makes it INSERT.
  - A note of 240 emoji (480 UTF-16 units) is rejected.
  - Trimming works. Page past pages and empty fields give errors.
  - The list query strings for inbox, spam and `before` are correct.
- **Actions** (with `next/cache` and `next/headers` mocked)
  - `updateTag` is called only on success.
  - Every action redirects when not admin.
  - `signOutAction` deletes the cookies even when logout fails.

### Database (`supabase test db`)

The §6 tests, plus: a non-admin PATCH on `reading` and `contact_message` changes 0 rows.

### Browser checks (qa-tester Playwright)

There is no Playwright suite in the repo, so these are qa-tester's scripted checks. One browser at a time, and only with at least 1.5 GB RAM free.

1. **`next build` output:** `/` and `/quick` stay prerendered (partial); `/admin` is dynamic.
2. **No env:**
   - `/admin` shows "Admin is off".
   - It has `<meta name="robots" content="noindex,nofollow…">` and the `X-Robots-Tag` and `frame-ancestors` headers.
   - axe is clean. Layout works at 375 and 1440.
3. **Supabase test project:**
   - Full GitHub sign-in.
   - `context.cookies()` shows HttpOnly, Lax, `Path=/admin`, and no admin cookie on `/`.
   - Mark read, then unread.
   - Spam tab.
   - Save Reading, then `/` and `/quick` show the new book on the first load.
   - Invalid note shows errors.
   - Refresh Chess.com shows a result; the status panel shows the new `checked_at`.
   - Sign out; then Back plus reload shows the sign-in card.
4. **Same as step 3 with JavaScript disabled:** mark read, save Reading and sign out all work.
5. **Keyboard only:** you can reach every control and see focus. Screen-reader names on the message buttons are correct.
6. **Second GitHub account:** sees "This account isn't the owner", and no cookies are set.
7. **Expired token:** set `ms_admin_at` to an expired JWT and reload. The proxy refreshes it silently.

---

## 13. Build order (each step can be tested on its own)

1. **database-expert:** §6 migration plus RLS tests. Can run in parallel with steps 2–3.
2. **backend-dev:** `rest.ts` extensions plus tests.
3. **backend-dev:** `lib/admin/{config,pkce,gotrue,cookies}` plus tests.
4. **backend-dev:** `auth/login`, `auth/callback`, `session.ts`, a minimal `/admin` page (sign-in / not-allowed / "Signed in" / sign out). Check by hand against a test Supabase project.
5. **backend-dev:** `adminProxy` plus the `proxy.ts` matcher and branch, plus tests.
6. **frontend-dev + backend-dev:** Messages list, tabs, mark read/unread.
7. Reading form plus `updateTag`.
8. Chess refresh plus status panel.
9. **frontend-dev:** a11y and no-JS pass. Then update `supabase/README.md` (the upsert line, the admin flow, the sign-ups switch) and MY_GUIDE. Then code-reviewer, then qa-tester.

---

## 14. Risks

| Risk | Mitigation |
|---|---|
| A PostgREST upsert would need `update(id)` | PATCH-then-INSERT (§7); RLS test does a real PATCH |
| Sign-out doesn't kill the JWT for up to 1 h | §6 session check in `is_admin()` |
| Refresh-token reuse or race (parallel RSC and action requests) | Refresh only near expiry, in one place (proxy); Supabase's 10 s reuse window returns the same session; a 400 clears cookies → clean re-login |
| Cookie over 4 KB dropped silently | Size guard with a clear error (§4) |
| Strangers sign up through GitHub (rows in `auth.users`) | They get nothing (RLS plus the gate). Owner turns off "Allow new users to sign up" after the first sign-in |
| `cookies()` outside Suspense breaks the build | Page structure in §2; the `next build` check is in the test plan |
| A proxy matcher change drops the refresh | Actions and render still check admin themselves; worst case a session ends early |
| Clickjacking on admin buttons | `frame-ancestors 'none'` |
| Host-header spoof in `redirect_to` | Supabase redirect allow-list; no user-supplied `next` |
| Supabase Auth response shape changes | zod-validated `Session`; failures map to "expired, try again" |
| Previews have no Supabase env (README advice) | Admin shows "off" there; it works on production and locally |
| Local `.env.local` pointing at the real project writes `live_snapshot` on dev and build | Known (README); use a second free project for local admin work |

---

## 15. Owner checklist (plain English)

1. **Create the Supabase project.** Follow `supabase/README.md` step 1.
2. **Run the migration(s).** Step 2 of the README. Also run the new `…_admin_session_check.sql` once it exists. Do **not** run `seed.sql` on the real project.
3. **Make a GitHub OAuth App.** GitHub → Settings → Developer settings → OAuth Apps → New.
   - Homepage URL: your site.
   - Callback URL: `https://<project-ref>.supabase.co/auth/v1/callback`. That is Supabase's address, not your site's.
   - Copy the Client ID and create a Client secret.
4. **Turn on GitHub in Supabase.** Authentication → Sign In / Providers → GitHub. Switch it on, paste the ID and secret, save.
5. **Tell Supabase where it may send you back.** Authentication → URL Configuration:
   - Site URL: `https://<your-domain>`
   - Redirect URLs: add `https://<your-domain>/admin/auth/callback` and `http://localhost:3000/admin/auth/callback`
6. **Make yourself admin.**
   - Get your GitHub **number** id from `https://api.github.com/users/<username>` (the `"id"` value).
   - In the SQL Editor run: `insert into private.admin (github_id, note) values ('<id>', 'site owner');`
7. **Add the Vercel env vars.** Project → Settings → Environment Variables, **Production** only. Never use a `NEXT_PUBLIC_` prefix.
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY` (the publishable key)
   - `SUPABASE_SERVICE_ROLE_KEY` (the secret key)
   - `CONTACT_HASH_SALT`
8. **Redeploy, then sign in once** at `https://<your-domain>/admin`.
9. **Close the door to strangers.** Authentication → Sign In / Providers → turn off **"Allow new users to sign up"**. Your account already exists, so you can still sign in.
10. **Quick check.** Change the book on `/admin`, then open `/`. The new book should be there straight away.

---

Relevant files:
- `/home/minimystical/Development/Portfolio-wt/step7-data/supabase/migrations/20261220120000_init.sql` (`is_admin` is about line 50; reading grants are lines 371–373)
- `/home/minimystical/Development/Portfolio-wt/step7-data/supabase/README.md` (lines 141 and 145 need updating as noted)
- `/home/minimystical/Development/Portfolio-wt/step7-data/lib/db/rest.ts` (lines 42, 62, 75, 122)
- `/home/minimystical/Development/Portfolio-wt/step7-data/lib/db/reading.ts`
- `/home/minimystical/Development/Portfolio-wt/step7-data/lib/db/reading-source.ts`
- `/home/minimystical/Development/Portfolio-wt/step7-data/lib/live/chess.ts`
- `/home/minimystical/Development/Portfolio-wt/step7-data/lib/live/chesscom.ts` (line 114)
- `/home/minimystical/Development/Portfolio-wt/step7-data/lib/contact/action.ts`
- `/home/minimystical/Development/Portfolio-wt/step7-data/lib/content/schemas.ts` (line 100)
- `/home/minimystical/Development/Portfolio-wt/step7-data/proxy.ts` (matcher at line 59)
- `/home/minimystical/Development/Portfolio-wt/step7-data/test/proxy.test.ts`

Next.js docs used (under `/home/minimystical/Development/Portfolio-wt/step7-data/node_modules/next/dist/docs/`):
- `app/guides/authentication-with-cache-components.md`
- `app/api-reference/functions/updateTag.md`
- `app/api-reference/functions/revalidateTag.md`
- `app/api-reference/functions/cookies.md`
- `app/api-reference/file-conventions/proxy.md`
- `app/guides/data-security.md`
- `messages/blocking-prerender-runtime.md`
- `app/api-reference/config/next-config-js/cacheHandlers.md`

Not checked: whether PostgREST's merge-duplicates puts the conflict column into `DO UPDATE SET`. I believe it does, and the design avoids depending on it either way.
