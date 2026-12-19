-- =============================================================================
-- The Midnight Study: step 7 initial schema
--
-- Tables
--   public.contact_message   messages from the contact form (private)
--   public.contact_attempt   one row per contact POST, for the rate limiter (private)
--   public.live_snapshot     last good value of each live feed, e.g. Chess.com
--   public.reading           the single "Currently reading" book
--   private.admin            GitHub user id(s) allowed into /admin
--
-- Access model
--   * RLS is ON for every table.
--   * anon (any visitor): nothing at all. The site reads live_snapshot and
--     reading on the server with the service role (PLAN.md "no public access").
--   * authenticated (anyone logged in with GitHub): may call
--     public.am_i_admin(); everything else only when private.is_admin() is
--     true (read contact_message, set contact_message.read_at, read/insert/
--     update reading).
--   * service_role (server only, never shipped to the browser): reads all four
--     public tables; writes contact_message, contact_attempt (via
--     contact_rate_hit), live_snapshot and reading.
--   * Nightly pg_cron job: drops rate-limit rows older than 1 day and spam
--     messages older than 30 days. All other messages are kept.
--   * Supabase grants ALL on new public tables/functions to anon,
--     authenticated and service_role by default, so every object below starts
--     with an explicit REVOKE and then grants only what is needed.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Private schema: not exposed by the Data API (PostgREST), so nothing in it is
-- reachable over HTTP. Holds the admin list and helper functions.
-- -----------------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public;
-- authenticated needs USAGE so RLS policies can call private.is_admin().
-- It gets no rights on any table in this schema.
grant usage on schema private to authenticated;

create table private.admin (
  github_id  text primary key
             check (github_id ~ '^[0-9]{1,20}$'),          -- GitHub numeric user id
  note       text check (char_length(note) <= 80),
  created_at timestamptz not null default now()
);
comment on table private.admin is
  'GitHub numeric user ids allowed into /admin. Matched against auth.identities.provider_id (provider = github).';
alter table private.admin enable row level security;     -- no policies: owner-only
revoke all on table private.admin from public, anon, authenticated, service_role;

-- is_admin(): true only when the current JWT user has a GitHub identity whose
-- provider id is in private.admin.
--
-- Why auth.identities and not the JWT: user_metadata in the JWT can be edited
-- by the user themselves (supabase.auth.updateUser), so a provider_id read
-- from there could be spoofed. auth.identities is written only by Supabase
-- Auth during the OAuth login.
--
-- SECURITY DEFINER so it can read auth.identities and private.admin, which
-- authenticated cannot read directly. search_path is pinned to ''.
create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.identities i
    join private.admin a on a.github_id = i.provider_id
    where i.provider = 'github'
      and i.user_id = (select auth.uid())
  );
$$;
comment on function private.is_admin() is
  'True when the signed-in user is linked to a GitHub account listed in private.admin.';
revoke all on function private.is_admin() from public, anon, authenticated, service_role;
grant execute on function private.is_admin() to authenticated;

-- am_i_admin(): the app's single admin check (supabase.rpc('am_i_admin') with
-- the logged-in user's session). Public wrapper so the Data API can reach it;
-- private.admin stays the one source of truth (no ADMIN_GITHUB_ID env var).
create function public.am_i_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_admin();
$$;
comment on function public.am_i_admin() is
  'True when the caller is the site admin. For the /admin gate. Callable by authenticated only.';
revoke all on function public.am_i_admin() from public, anon, authenticated, service_role;
grant execute on function public.am_i_admin() to authenticated;

-- Keeps updated_at honest on UPDATE.
create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function private.set_updated_at() from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- contact_message
-- Matches design/m8/ARCHITECTURE.md "Step-7 seam". Length checks mirror
-- LIMITS in lib/contact/schema.ts = { name: [1, 80], email: 254, message: [10, 4000] }.
--
-- Note on lengths: zod counts UTF-16 code units (JS string .length), Postgres
-- char_length counts Unicode code points. One code point is 1 or 2 UTF-16
-- units, so every string zod accepts has between ceil(n/2) and n code points.
-- The DB therefore enforces the same maxima, and a minimum of 5 for message
-- (ceil(10/2)): a message of 5 emoji is 10 units for zod and must not be
-- rejected here, or it would be lost. The DB is the backstop, zod is the gate.
-- -----------------------------------------------------------------------------
create table public.contact_message (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  name        text not null
              check (char_length(name) between 1 and 80)
              check (name !~ '[[:cntrl:]]'),               -- no CR/LF: header-safe
  email       text not null
              check (char_length(email) between 3 and 254)
              check (email !~ '[[:space:][:cntrl:]]' and position('@' in email) > 1),
  message     text not null
              -- 5, not 10: zod's 10 is UTF-16 units; 5 emoji = 10 units = 5 code points.
              check (char_length(message) between 5 and 4000),
  status      text not null default 'received'
              check (status in ('received', 'sent', 'failed', 'spam')),
  resend_id   text check (char_length(resend_id) <= 100),
  error_kind  text check (char_length(error_kind) <= 100),
  ip_hash     text not null
              check (ip_hash ~ '^[0-9a-f]{64}$'),          -- HMAC-SHA256 hex; a raw IP can never fit
  user_agent  text check (char_length(user_agent) <= 512),
  read_at     timestamptz
);
comment on table public.contact_message is
  'Contact form messages. Written by the server (service role); read and marked read by the admin.';
comment on column public.contact_message.ip_hash is
  'HMAC-SHA256(key = CONTACT_HASH_SALT, data = ip) as 64 lowercase hex chars. The raw IP is never stored.';
comment on column public.contact_message.read_at is
  'Set by the admin ("mark read"). Null = unread.';

-- Admin list: newest first.
create index contact_message_created_at_idx on public.contact_message (created_at desc);

alter table public.contact_message enable row level security;

revoke all on table public.contact_message from public, anon, authenticated, service_role;
-- Server: insert the message, update status/resend_id/error_kind after the send.
grant select, insert, update on table public.contact_message to service_role;
-- Admin (RLS below limits these to is_admin()): read all, change read_at only.
grant select on table public.contact_message to authenticated;
grant update (read_at) on table public.contact_message to authenticated;

create policy contact_message_admin_select
  on public.contact_message
  for select
  to authenticated
  using ((select private.is_admin()));

create policy contact_message_admin_update
  on public.contact_message
  for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- -----------------------------------------------------------------------------
-- contact_attempt: the durable rate limiter. One row per contact POST that
-- passed the spam check. Rows older than 1 day are purged by pg_cron.
-- -----------------------------------------------------------------------------
create table public.contact_attempt (
  id         bigint generated always as identity primary key,
  ip_hash    text not null check (ip_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now()
);
comment on table public.contact_attempt is
  'Rate-limit log for the contact form. Use public.contact_rate_hit(). Purged after 1 day.';

-- Per-IP window count (the limiter).
create index contact_attempt_ip_hash_created_at_idx
  on public.contact_attempt (ip_hash, created_at);
-- Global window count + the daily purge.
create index contact_attempt_created_at_idx
  on public.contact_attempt (created_at);

alter table public.contact_attempt enable row level security;   -- no policies
revoke all on table public.contact_attempt from public, anon, authenticated, service_role;
grant select, insert on table public.contact_attempt to service_role;

-- contact_rate_hit(): record one attempt and say whether it is allowed.
-- Allowed = at most p_max_per_ip attempts from this ip_hash AND at most
-- p_max_global attempts from anyone within the last p_window_seconds
-- (both counts include this attempt). Blocked attempts are recorded too, so
-- someone who keeps hammering stays blocked until they stop for a window.
-- A transaction-scoped advisory lock serialises callers, so two requests
-- cannot both slip under the limit. Contact traffic is tiny, so the lock costs
-- nothing in practice.
-- Defaults match the in-memory limiter in ARCHITECTURE.md (5 per IP and
-- 30 overall per 10 minutes).
-- Called from the server with the service role: supabase.rpc('contact_rate_hit', {...}).
create function public.contact_rate_hit(
  p_ip_hash        text,
  p_window_seconds integer default 600,
  p_max_per_ip     integer default 5,
  p_max_global     integer default 30
)
returns boolean
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_since  timestamptz;
  v_ip     integer;
  v_global integer;
begin
  if p_window_seconds is null or p_window_seconds not between 1 and 86400 then
    raise exception 'p_window_seconds must be between 1 and 86400' using errcode = '22023';
  end if;
  if p_max_per_ip is null or p_max_per_ip < 1 or p_max_global is null or p_max_global < 1 then
    raise exception 'limits must be >= 1' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('public.contact_rate_hit', 0));

  insert into public.contact_attempt (ip_hash) values (p_ip_hash);

  v_since := now() - make_interval(secs => p_window_seconds);

  select count(*) into v_ip
  from public.contact_attempt
  where ip_hash = p_ip_hash and created_at > v_since;

  select count(*) into v_global
  from public.contact_attempt
  where created_at > v_since;

  return v_ip <= p_max_per_ip and v_global <= p_max_global;
end;
$$;
comment on function public.contact_rate_hit(text, integer, integer, integer) is
  'Records a contact attempt and returns true if it is within the per-IP and global limits.';
revoke all on function public.contact_rate_hit(text, integer, integer, integer)
  from public, anon, authenticated;
grant execute on function public.contact_rate_hit(text, integer, integer, integer) to service_role;

-- Purge: delete attempts older than 1 day. Returns how many rows went.
create function private.purge_contact_attempts()
returns integer
language sql
set search_path = ''
as $$
  with gone as (
    delete from public.contact_attempt
    where created_at < now() - interval '1 day'
    returning 1
  )
  select count(*)::integer from gone;
$$;
revoke all on function private.purge_contact_attempts() from public, anon, authenticated, service_role;

-- Retention: delete spam messages older than 30 days. Every other status
-- (received / sent / failed) is kept until the owner deletes it by hand.
-- Returns how many rows went. The contact_message_created_at_idx range scan
-- serves it (the table is small; no extra partial index needed).
create function private.purge_spam_messages()
returns integer
language sql
set search_path = ''
as $$
  with gone as (
    delete from public.contact_message
    where status = 'spam'
      and created_at < now() - interval '30 days'
    returning 1
  )
  select count(*)::integer from gone;
$$;
revoke all on function private.purge_spam_messages() from public, anon, authenticated, service_role;

-- pg_cron ships with every Supabase project (and the local CLI stack).
-- cron.schedule with a job name is an upsert, so re-running is safe.
-- One nightly job, 03:17 UTC, runs both purges as the role that scheduled it
-- (postgres, the table owner).
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule(
  'nightly-cleanup',
  '17 3 * * *',
  $$select private.purge_contact_attempts(), private.purge_spam_messages()$$
);

-- -----------------------------------------------------------------------------
-- live_snapshot: one row per live feed (key 'chesscom' for now).
--   payload / fetched_at = the LAST GOOD value and when it was fetched.
--     Both null until the first success (the site then shows its "empty" copy).
--   checked_at / ok / error = the LATEST attempt, good or bad.
-- On success the server upserts all columns. On failure it upserts only
-- key, checked_at, ok = false, error, so the last good payload is kept and the
-- site can say "LAST SEEN 3H AGO" from fetched_at.
-- -----------------------------------------------------------------------------
create table public.live_snapshot (
  key        text primary key
             check (key ~ '^[a-z0-9_-]{1,40}$'),
  payload    jsonb
             check (jsonb_typeof(payload) = 'object')
             check (octet_length(payload::text) <= 65536),
  fetched_at timestamptz,
  checked_at timestamptz not null default now(),
  ok         boolean not null default false,
  error      text check (char_length(error) <= 500),
  constraint live_snapshot_payload_has_time check ((payload is null) = (fetched_at is null)),
  constraint live_snapshot_ok_has_payload   check (not ok or payload is not null),
  constraint live_snapshot_ok_no_error      check (not ok or error is null)
);
comment on table public.live_snapshot is
  'Last good value per live feed, so the site can show stale data when an API is down.';
comment on column public.live_snapshot.error is
  'Last error, for debugging. Server-side only; never send it to the browser.';

-- Server-only table: the site reads it with the service role and renders the
-- result, so anon/authenticated get no grants and there are no policies.
alter table public.live_snapshot enable row level security;
revoke all on table public.live_snapshot from public, anon, authenticated, service_role;
grant select, insert, update on table public.live_snapshot to service_role;

-- -----------------------------------------------------------------------------
-- reading: the one "Currently reading" book. The primary key can only be 1,
-- so there is never more than one row. Nobody but the database owner can
-- delete it. No row yet = the site falls back to content/reading.ts.
-- Length limits match readingSchema in lib/content/schemas.ts
-- (title 1-80, author 1-60, note 1-240).
-- -----------------------------------------------------------------------------
create table public.reading (
  id          smallint primary key default 1
              constraint reading_single_row check (id = 1),
  title       text not null check (char_length(title) between 1 and 80),
  author      text not null check (char_length(author) between 1 and 60),
  page        integer not null check (page >= 0),
  total_pages integer not null check (total_pages between 1 and 20000),
  note        text not null check (char_length(note) between 1 and 240),  -- "what I think so far"
  isbn        text check (isbn ~ '^([0-9]{9}[0-9X]|97[89][0-9]{10})$'),  -- for the Open Library cover
  updated_at  timestamptz not null default now(),
  constraint reading_page_within_book check (page <= total_pages)
);
comment on table public.reading is
  'The single current book (id is always 1). Updated by the admin.';
comment on column public.reading.isbn is
  'Optional ISBN-10 or ISBN-13 (digits only) used to fetch the Open Library cover.';

create trigger reading_set_updated_at
  before update on public.reading
  for each row execute function private.set_updated_at();

alter table public.reading enable row level security;
revoke all on table public.reading from public, anon, authenticated, service_role;
-- Visitors never query it: the site reads it on the server with the service
-- role. The admin edits it from /admin with their own session; the grants
-- below go to authenticated, and RLS limits them to is_admin(). The admin
-- needs SELECT too: an upsert (ON CONFLICT DO UPDATE) and UPDATE ... RETURNING
-- read the row. No DELETE for anyone.
grant select (id, title, author, page, total_pages, note, isbn, updated_at)
  on table public.reading to authenticated;
grant insert (id, title, author, page, total_pages, note, isbn)
  on table public.reading to authenticated;
grant update (title, author, page, total_pages, note, isbn)
  on table public.reading to authenticated;
-- Server reads it for the page (and may write it from a script); no delete.
grant select, insert, update on table public.reading to service_role;

create policy reading_admin_select
  on public.reading
  for select
  to authenticated
  using ((select private.is_admin()));

create policy reading_admin_insert
  on public.reading
  for insert
  to authenticated
  with check ((select private.is_admin()));

create policy reading_admin_update
  on public.reading
  for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));
