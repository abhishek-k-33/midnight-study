# Database (Supabase)

This folder holds everything the site's database needs:

| File | What it is |
|---|---|
| `migrations/20261220120000_init.sql` | Creates all tables, security rules and the clean-up job. Run it once. |
| `migrations/20261221090000_admin_session_check.sql` | Makes signing out of `/admin` take effect at once (see below). Run it once, after the first one. |
| `migrations/20261221100000_rate_allowed.sql` | Fixes the contact rate limit so blocked attempts don't use up the overall budget. Run it after the admin one. |
| `seed.sql` | Made-up sample rows for **local testing only**. Never run it on the real project. |
| `tests/rls.test.sql` | Automatic checks that the security rules work (run with `supabase test db`). |

## The tables, in plain words

| Table | What it stores | Who can see it |
|---|---|---|
| `contact_message` | Each message sent through the contact form: name, email, message, whether the email went out, and when you read it. Spam older than 30 days is deleted every night; real messages are kept. | Only you (the admin) and the server. Visitors can never read it. |
| `contact_attempt` | A tiny log of "someone sent the form" with a scrambled IP, used to stop floods (max 5 per person and 30 overall per 10 minutes). Rows older than 1 day are deleted every night. | Only the server. |
| `live_snapshot` | The last good answer from Chess.com (your Rapid rating and games count). If Chess.com is down, the site shows this with "LAST SEEN 3H AGO". | Only the server. It reads it and puts the numbers in the page. |
| `reading` | The one book you are reading now: title, author, page, total pages, a short note (240 characters max, same as `readingSchema`) and an optional ISBN for the cover. Only one row can ever exist. | The server reads it for the page. Only you can change it (from `/admin`). Nobody can delete it. |
| `private.admin` | Your GitHub user id. This is how the database knows you are the admin. | Nobody through the website. Only you, in the Supabase SQL editor. |

**About IP addresses:** the real IP is never saved. The server saves an
HMAC-SHA256 of the IP, with `CONTACT_HASH_SALT` as the key: a 64-character
code that cannot be turned back into the IP without the salt. The database
refuses anything that does not look like that code, so a raw IP cannot be
saved by mistake. In the app (Node):

```ts
import { createHmac } from "node:crypto";
const ipHash = createHmac("sha256", process.env.CONTACT_HASH_SALT!).update(ip).digest("hex");
```

**How "admin" works:** when you log in with GitHub, Supabase records your
GitHub account id. The database checks that id against `private.admin`. It
does not trust anything the browser sends, so nobody can pretend to be you.
The `private.admin` table is the only place your id lives. The app asks the
database "is this person the admin?" with `supabase.rpc('am_i_admin')`, using
the logged-in user's session. It answers `true` or `false`.

It also checks that your login session is still open. When you sign out,
Supabase closes the session, and from that moment the old login token stops
counting as admin, even though the token itself would still be valid for up
to an hour. (Without this check, someone who copied the token could keep
using it until it expired.)

## Set it up (one time)

### 1. Create the project

1. Go to <https://supabase.com/dashboard> and click **New project**.
2. Pick a name (for example `midnight-study`), a strong database password
   (save it in your password manager) and the region closest to your visitors.
   The Free plan is enough.
3. Wait about 2 minutes until the project is ready.

### 2. Apply the migrations

There are three files, and the order matters (oldest name first). Pick **one** way.

**Way A: the dashboard (no tools needed)**

1. In the project, open **SQL Editor** → **New query**.
2. Open `supabase/migrations/20261220120000_init.sql`, copy all of it, paste it in.
3. Click **Run**. You should see "Success. No rows returned".
4. Open a **New query** again and do the same with each other file in
   `supabase/migrations/`, oldest name first:
   `20261221090000_admin_session_check.sql`, then
   `20261221100000_rate_allowed.sql`.
5. Do **not** run `seed.sql` here.

**Way B: the Supabase CLI**

```bash
# once, from the repo root
npx supabase login
npx supabase init            # only if supabase/config.toml does not exist yet
npx supabase link --project-ref <your-project-ref>   # the ref is in the dashboard URL
npx supabase db push         # applies every file in migrations/, oldest first;
                             # it does NOT run seed.sql
```

### 3. Turn on GitHub login

1. On GitHub: **Settings → Developer settings → OAuth Apps → New OAuth App**.
   - Homepage URL: your site URL.
   - Authorization callback URL: `https://<your-project-ref>.supabase.co/auth/v1/callback`
2. Copy the **Client ID** and make a **Client secret**.
3. In Supabase: **Authentication → Sign In / Providers → GitHub**, switch it on,
   paste both, save.
4. In **Authentication → URL Configuration**, set the Site URL to your site and
   add `http://localhost:3000/**` to the redirect URLs for local work.

### 4. Make yourself the admin

1. Find your GitHub **number** id (not your username): open
   `https://api.github.com/users/<your-github-username>` and copy the `"id"` value.
2. In the **SQL Editor**, run (with your number):

   ```sql
   insert into private.admin (github_id, note) values ('12345678', 'site owner');
   ```

   That's it: there is no env var for this. To hand admin to another account,
   change this row.

### 5. Admin sign-in setup

This is what lets you open `/admin` and log in with GitHub. Do it once, on
the real project. (Steps 3 and 4 above are the short version; this is the
full list in order.)

1. **Migrations.** Make sure you ran both migration files (step 2).
2. **GitHub OAuth app.** On GitHub: **Settings → Developer settings → OAuth
   Apps → New OAuth App**.
   - Homepage URL: your site, e.g. `https://<your-domain>`.
   - Authorization callback URL:
     `https://<your-project-ref>.supabase.co/auth/v1/callback`. This is
     Supabase's address, not your site's.
   - Copy the **Client ID** and create a **Client secret**.
3. **Turn on GitHub in Supabase.** **Authentication → Sign In / Providers →
   GitHub**. Switch it on, paste the ID and the secret, save.
4. **Say where Supabase may send you back.** **Authentication → URL
   Configuration**:
   - Site URL: `https://<your-domain>`
   - Redirect URLs: add `https://<your-domain>/admin/auth/callback` and
     `http://localhost:3000/admin/auth/callback`.
5. **Make yourself admin.** Get your GitHub **number** id from
   `https://api.github.com/users/<your-github-username>` (the `"id"` value),
   then in the **SQL Editor** run:

   ```sql
   insert into private.admin (github_id, note) values ('<your id>', 'site owner');
   ```

6. **Add the env vars in Vercel.** **Project → Settings → Environment
   Variables**, set for **Production only**, never with a `NEXT_PUBLIC_`
   prefix:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY` (the publishable key)
   - `SUPABASE_SERVICE_ROLE_KEY` (the secret key)
   - `CONTACT_HASH_SALT`

   See "Env vars the app needs" below for where each one comes from.
7. **Redeploy, then sign in once** at `https://<your-domain>/admin`. This
   creates your user in Supabase.
8. **Close the door to strangers.** **Authentication → Sign In / Providers**
   → turn off **"Allow new users to sign up"**. Your account already exists,
   so you can still sign in. (Strangers could never see anything anyway, but
   this stops them from even creating an account.)
9. **Quick check.** Change the book on `/admin`, then open `/`. The new book
   should be there straight away.

### 6. Check the clean-up job

In **Integrations → Cron** (or run `select * from cron.job;`) you should see
`nightly-cleanup`, daily at 03:17 UTC. It deletes rate-limit rows older than
1 day and spam messages older than 30 days. Optional: Supabase keeps a log of
every cron run. To stop that log growing forever, you can add:

```sql
select cron.schedule('cron-history-cleanup', '0 4 * * *',
  $$delete from cron.job_run_details where end_time < now() - interval '7 days'$$);
```

## Env vars the app needs

Put these in Vercel (**Project → Settings → Environment Variables**) and in a
local `.env.local` that is **never committed**. Values below are fake.

> **Builds write to the database.** When `SUPABASE_URL` and
> `SUPABASE_SERVICE_ROLE_KEY` are set, every `next build` (and every background
> refresh) fetches Chess.com and writes `live_snapshot`. So in Vercel, set the
> two `SUPABASE_*` vars for **Production only**, or give Preview deployments a
> separate Supabase project. A local `next build` with a `.env.local` that
> points at the real project writes to it too: leave them empty locally, or
> use a separate project.

| Name | Where to find it | Secret? |
|---|---|---|
| `SUPABASE_URL` | Dashboard → **Project Settings → API** → Project URL, e.g. `https://abcd1234.supabase.co` | No |
| `SUPABASE_ANON_KEY` | Same page. Newer projects call it the **publishable** key (`sb_publishable_…`), older ones the **anon** key. Used only for GitHub login and the `/admin` page. | No. On its own it can read nothing. |
| `SUPABASE_SERVICE_ROLE_KEY` | Same page. Newer projects call it the **secret** key (`sb_secret_…`), older ones **service_role**. | **Yes. Server only.** Never in browser code, never with a `NEXT_PUBLIC_` prefix. It skips the security rules. |
| `CONTACT_HASH_SALT` | Make one: `openssl rand -hex 32` | **Yes.** If it changes, old IP codes no longer match (fine, they expire in a day). |

## How the app should use the tables

- **Rate limit:** `supabase.rpc('contact_rate_hit', { p_ip_hash })` with the
  service key. Returns `true` (go on) or `false` (too many). Per person it
  counts every attempt (so someone hammering stays blocked); the overall cap
  counts only allowed attempts (`contact_attempt.allowed`, added by
  `migrations/20261221100000_rate_allowed.sql`), so one flooder cannot lock
  everyone else out. Optional extra
  arguments: `p_window_seconds` (600), `p_max_per_ip` (5), `p_max_global` (30).
- **Save a message:** insert into `contact_message` with the service key
  (status `received`, or `spam` for timing (fast-fill) hits; honeypot hits are
  not stored), then after Resend answers, update `status` to `sent` +
  `resend_id`, or `failed` + `error_kind`. A `spam` row whose email went out
  keeps `spam`; if its email failed it becomes `failed`, so the 30-day spam
  purge never deletes a message nobody received.

**Where this lives in the app:** `lib/db/contact-store.ts` (save + mark
delivered) and `lib/db/rate-limiter.ts` (the `contact_rate_hit` call), wired in
`lib/contact/action.ts`. They switch on only when `SUPABASE_URL`,
`SUPABASE_SERVICE_ROLE_KEY` **and** `CONTACT_HASH_SALT` are all set, and never
in "pretend" mode (no Resend key outside production). Then:
- the visitor sees "sent" only when the email actually went out. If it failed
  (or there is no Resend key in production), the message is still saved with
  status `failed` and the visitor sees the usual "email me directly" message;
- if the database is down, the rate limit falls back to the in-memory one
  (people are not blocked) and the message is only emailed;
- IPv6 visitors are counted per /64 block (one home or phone usually has a
  whole /64), IPv4 per address.
- without the salt, nothing is stored (the IP code cannot be made safely).
- **Chess.com success:** upsert `live_snapshot` with
  `{ key: 'chesscom', payload, fetched_at: now, checked_at: now, ok: true, error: null }`.
- **Chess.com failure:** upsert only `{ key: 'chesscom', checked_at: now, ok: false, error }`.
  The old `payload` and `fetched_at` stay, so the site can say "last seen".
  No row, or a row with `payload` null, means "empty".
- **Reading (site):** the server reads it with the service key. No row means
  "use `content/reading.ts`".
- **Reading (admin):** with the admin's own session, **PATCH, then INSERT if
  needed**. First `PATCH reading?id=eq.1` with `title, author, page,
  total_pages, note` (and `isbn` if you change it), **without `id` in the
  body**, asking for `select=id` back. If 0 rows come back (the table is
  empty), `POST reading` with `id: 1` plus the same fields. List columns, not
  `select('*')`.
  Why not an upsert: a PostgREST upsert turns every field in the body into
  "update this column", `id` included. The admin is not allowed to change
  `id` (there is no `update(id)` grant, on purpose), so the upsert would fail
  with "permission denied".
- **Live snapshot (site):** the server reads it with the service key. Never send
  the `error` column to the browser.
- **Admin gate:** `supabase.rpc('am_i_admin')` with the user's session.
- **Messages (admin):** with the admin's own session, read `contact_message`
  newest first, and update only `read_at` to mark one read.

## Local testing (optional, needs Docker)

```bash
npx supabase start      # starts a local database (uses a lot of memory)
npx supabase db reset   # applies the migration + seed.sql
npx supabase test db    # runs tests/rls.test.sql
npx supabase stop
```

## Undo (only if you really need to)

Supabase has no automatic "down" migration. This removes everything the
migration made, **including all saved messages**. Run it only on purpose:

```sql
select cron.unschedule('nightly-cleanup');
drop table if exists public.contact_message, public.contact_attempt,
                     public.live_snapshot, public.reading;
drop function if exists public.contact_rate_hit(text, integer, integer, integer);
drop function if exists public.am_i_admin();
drop schema if exists private cascade;
```

To undo **only** the sign-out check (`20261221090000_admin_session_check.sql`)
and keep everything else, run the `create function private.is_admin()` block
from `20261220120000_init.sql` again, with `create or replace function`
instead of `create function`, followed by its two `revoke` / `grant` lines.
