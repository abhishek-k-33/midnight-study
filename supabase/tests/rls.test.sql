-- RLS and constraint tests for the step-7 schema.
-- Run locally with:  supabase test db
-- Everything runs in one transaction that is rolled back, so nothing is kept.
-- The tests do not rely on seed.sql: they clear the rows they need first.
begin;
create extension if not exists pgtap with schema extensions;
select plan(101);

-- ---------------------------------------------------------------------------
-- Setup (as postgres)
-- ---------------------------------------------------------------------------
delete from public.reading;
delete from public.contact_attempt;
delete from public.contact_message;

-- Admin: GitHub id 1000001. Stranger: GitHub id 1000002, but with the
-- admin's id planted in their editable user_metadata (must NOT count).
insert into auth.users (id, email, raw_user_meta_data)
values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'admin@example.test',
   '{"provider_id":"1000001"}'::jsonb),
  ('aaaaaaaa-0000-4000-8000-000000000002', 'stranger@example.test',
   '{"provider_id":"1000001","user_name":"not-the-admin"}'::jsonb);

insert into auth.identities (id, user_id, provider, provider_id, identity_data)
values
  (gen_random_uuid(), 'aaaaaaaa-0000-4000-8000-000000000001', 'github', '1000001',
   '{"sub":"1000001"}'::jsonb),
  (gen_random_uuid(), 'aaaaaaaa-0000-4000-8000-000000000002', 'github', '1000002',
   '{"sub":"1000002"}'::jsonb);

insert into private.admin (github_id, note) values ('1000001', 'test admin')
on conflict (github_id) do nothing;

-- Sessions. Since 20261221090000_admin_session_check.sql, is_admin() also
-- needs the token's session_id claim to match a live row in auth.sessions
-- for the same user. Only (id, user_id) are filled in; the other columns are
-- nullable or have defaults in the Supabase auth schema we know of.
-- CONFIRM ON FIRST `supabase test db`: the auth.sessions shape is owned by
-- Supabase Auth, not by our migrations; if this insert fails, add whatever
-- NOT NULL column it names.
--   ...0001  the admin's live session
--   ...0002  the stranger's live session
--   ...0003  a second admin session that section 4b signs out (deletes)
insert into auth.sessions (id, user_id)
values
  ('dddddddd-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001'),
  ('dddddddd-0000-4000-8000-000000000002', 'aaaaaaaa-0000-4000-8000-000000000002'),
  ('dddddddd-0000-4000-8000-000000000003', 'aaaaaaaa-0000-4000-8000-000000000001');

insert into public.contact_message (id, name, email, message, ip_hash)
values ('bbbbbbbb-0000-4000-8000-000000000001', 'Test Person', 'test@example.test',
        'A test message, long enough.', encode(sha256('test-ip'::bytea), 'hex'));

insert into public.live_snapshot (key, payload, fetched_at, ok, error)
values ('test-feed', '{"rating":1500}'::jsonb, now(), false, 'secret internal error')
on conflict (key) do update
  set payload = excluded.payload, fetched_at = excluded.fetched_at,
      ok = excluded.ok, error = excluded.error;

insert into public.reading (title, author, page, total_pages, note)
values ('Seed Book', 'Seed Author', 1, 100, 'Starting out.');

-- ---------------------------------------------------------------------------
-- 1. RLS is on everywhere (5)
-- ---------------------------------------------------------------------------
select ok((select relrowsecurity from pg_class where oid = 'public.contact_message'::regclass),
          'RLS on: contact_message');
select ok((select relrowsecurity from pg_class where oid = 'public.contact_attempt'::regclass),
          'RLS on: contact_attempt');
select ok((select relrowsecurity from pg_class where oid = 'public.live_snapshot'::regclass),
          'RLS on: live_snapshot');
select ok((select relrowsecurity from pg_class where oid = 'public.reading'::regclass),
          'RLS on: reading');
select ok((select relrowsecurity from pg_class where oid = 'private.admin'::regclass),
          'RLS on: private.admin');

-- ---------------------------------------------------------------------------
-- 2. anon (a visitor): no access to anything (18)
-- ---------------------------------------------------------------------------
set local role anon;

select throws_ok($$select id from public.contact_message$$, '42501', null,
                 'anon cannot read contact_message');
select throws_ok($$insert into public.contact_message (name, email, message, ip_hash)
                   values ('x', 'x@x.x', 'hello there world', repeat('a', 64))$$,
                 '42501', null, 'anon cannot insert contact_message');
select throws_ok($$update public.contact_message set read_at = now()$$, '42501', null,
                 'anon cannot update contact_message');
select throws_ok($$select id from public.contact_attempt$$, '42501', null,
                 'anon cannot read contact_attempt');
select throws_ok($$insert into public.contact_attempt (ip_hash) values (repeat('a', 64))$$,
                 '42501', null, 'anon cannot insert contact_attempt');
select throws_ok($$select public.contact_rate_hit(repeat('a', 64))$$, '42501', null,
                 'anon cannot call contact_rate_hit');

select throws_ok($$select key from public.live_snapshot$$, '42501', null,
                 'anon cannot read live_snapshot');
select throws_ok($$select payload from public.live_snapshot$$, '42501', null,
                 'anon cannot read live_snapshot.payload');
select throws_ok($$insert into public.live_snapshot (key) values ('anon-feed')$$, '42501', null,
                 'anon cannot insert live_snapshot');
select throws_ok($$update public.live_snapshot set ok = true$$, '42501', null,
                 'anon cannot update live_snapshot');

select throws_ok($$select title from public.reading$$, '42501', null,
                 'anon cannot read reading');
select throws_ok($$insert into public.reading (title, author, page, total_pages, note)
                   values ('t', 'a', 1, 2, 'x')$$, '42501', null, 'anon cannot insert reading');
select throws_ok($$update public.reading set page = 1$$, '42501', null,
                 'anon cannot update reading');
select throws_ok($$delete from public.reading$$, '42501', null, 'anon cannot delete reading');

select throws_ok($$select public.am_i_admin()$$, '42501', null,
                 'anon cannot call am_i_admin');
select throws_ok($$select private.is_admin()$$, '42501', null,
                 'anon cannot reach the private schema');
select throws_ok($$select github_id from private.admin$$, '42501', null,
                 'anon cannot read private.admin');
select throws_ok($$select private.purge_spam_messages()$$, '42501', null,
                 'anon cannot run the spam purge');

reset role;

-- ---------------------------------------------------------------------------
-- 3. Signed-in stranger (GitHub, not the admin) (19)
-- The stranger has a live session, so every "no" below comes from not being
-- in private.admin, not from a missing session.
-- auth.uid() reads request.jwt.claim.sub first; auth.jwt() reads
-- request.jwt.claims. Both are set so they always agree.
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000002';
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-4000-8000-000000000002","role":"authenticated","session_id":"dddddddd-0000-4000-8000-000000000002"}';

select is(public.am_i_admin(), false,
          'am_i_admin: stranger is not admin, even with the admin id in user_metadata');
select is(private.is_admin(), false, 'is_admin agrees for the stranger');
select is_empty($$select id from public.contact_message$$,
                'stranger sees no contact messages');
select is_empty($$update public.contact_message set read_at = now() returning id$$,
                'stranger marks no message read');
select throws_ok($$insert into public.contact_message (name, email, message, ip_hash)
                   values ('x', 'x@x.x', 'hello there world', repeat('a', 64))$$,
                 '42501', null, 'stranger cannot insert contact_message');
select throws_ok($$delete from public.contact_message$$, '42501', null,
                 'stranger cannot delete contact_message');
select throws_ok($$select id from public.contact_attempt$$, '42501', null,
                 'stranger cannot read contact_attempt');
select throws_ok($$select public.contact_rate_hit(repeat('a', 64))$$, '42501', null,
                 'stranger cannot call contact_rate_hit');
select throws_ok($$select key from public.live_snapshot$$, '42501', null,
                 'stranger cannot read live_snapshot');
select throws_ok($$select github_id from private.admin$$, '42501', null,
                 'stranger cannot read private.admin');
select throws_ok($$select private.purge_contact_attempts()$$, '42501', null,
                 'stranger cannot run the attempt purge');
select is_empty($$select title from public.reading$$, 'stranger sees no reading row');
select is_empty($$update public.reading set page = 99 returning page$$,
                'stranger updates no reading row');
-- The exact shapes the app sends through PostgREST (PATCH ?id=eq.<x>).
select is_empty($$update public.reading
                  set title = 'Hijack', author = 'X', page = 2, total_pages = 100, note = 'x'
                  where id = 1 returning id$$,
                'stranger PATCH reading?id=eq.1 changes 0 rows');
select is_empty($$update public.contact_message set read_at = now()
                  where id = 'bbbbbbbb-0000-4000-8000-000000000001' returning id$$,
                'stranger PATCH contact_message?id=eq.<id> changes 0 rows');
select throws_ok($$delete from public.reading$$, '42501', null,
                 'stranger cannot delete reading');

reset role;
-- The rows the stranger tried to change are intact.
select is((select read_at from public.contact_message
           where id = 'bbbbbbbb-0000-4000-8000-000000000001'), null,
          'stranger''s update left the message unread');
select is((select page from public.reading), 1, 'stranger''s update left the page alone');

-- Stranger insert into an empty reading table is stopped by the policy.
delete from public.reading;
set local role authenticated;
set local request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000002';
select throws_ok($$insert into public.reading (title, author, page, total_pages, note)
                   values ('t', 'a', 1, 2, 'x')$$, '42501', null,
                 'stranger cannot insert reading');
reset role;

-- ---------------------------------------------------------------------------
-- 4. Admin, live session (14)
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000001';
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated","session_id":"dddddddd-0000-4000-8000-000000000001"}';

select is(public.am_i_admin(), true, 'am_i_admin: admin is admin');
select results_eq($$select name from public.contact_message
                    where id = 'bbbbbbbb-0000-4000-8000-000000000001'$$,
                  array['Test Person'], 'admin reads contact messages');
select results_eq($$update public.contact_message set read_at = now()
                    where id = 'bbbbbbbb-0000-4000-8000-000000000001' returning id$$,
                  array['bbbbbbbb-0000-4000-8000-000000000001'::uuid], 'admin marks a message read');
select throws_ok($$update public.contact_message set name = 'changed'
                   where id = 'bbbbbbbb-0000-4000-8000-000000000001'$$, '42501', null,
                 'admin cannot change anything but read_at');
select throws_ok($$delete from public.contact_message$$, '42501', null,
                 'admin cannot delete contact messages');
select results_eq($$insert into public.reading (title, author, page, total_pages, note)
                    values ('Test Book', 'Test Author', 10, 100, 'Good so far.') returning title$$,
                  array['Test Book'], 'admin sets the current book');
select results_eq($$update public.reading set page = 42 returning page$$,
                  array[42], 'admin updates the page');
select results_eq($$insert into public.reading (id, title, author, page, total_pages, note)
                    values (1, 'Next Book', 'Next Author', 0, 200, 'Just started.')
                    on conflict (id) do update
                      set title = excluded.title, author = excluded.author, page = excluded.page,
                          total_pages = excluded.total_pages, note = excluded.note
                    returning title$$,
                  array['Next Book'], 'admin upserts the next book');
-- What /admin really does (ADMIN.md section 7): PATCH reading?id=eq.1 with the
-- whole form but NO id in the body, then INSERT only if 0 rows came back.
select results_eq($$update public.reading
                    set title = 'Next Book', author = 'Next Author', page = 3,
                        total_pages = 200, note = 'Patched.'
                    where id = 1 returning page$$,
                  array[3], 'admin can PATCH reading without sending id');
-- Why the app does not use a PostgREST upsert: merge-duplicates would SET
-- every column in the body, id included, and authenticated has no update(id).
select throws_ok($$update public.reading set id = 1 where id = 1$$, '42501', null,
                 'admin cannot update reading.id (so the app PATCHes, not upserts)');
select results_eq($$select title from public.reading$$, array['Next Book'],
                  'admin reads the current book');
select throws_ok($$delete from public.reading$$, '42501', null, 'admin cannot delete reading');
select throws_ok($$select key from public.live_snapshot$$, '42501', null,
                 'admin cannot read live_snapshot (server-only)');
select throws_ok($$update public.live_snapshot set ok = true$$, '42501', null,
                 'admin cannot write live_snapshot');

reset role;

-- ---------------------------------------------------------------------------
-- 4b. Admin after sign-out: the token is still signed and unexpired, but its
--     auth.sessions row is gone (9)
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000001';
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated","session_id":"dddddddd-0000-4000-8000-000000000003"}';
select is(public.am_i_admin(), true, 'admin with a second live session is admin');
reset role;

-- Sign-out deletes the session row (as Supabase Auth's /logout does).
delete from auth.sessions where id = 'dddddddd-0000-4000-8000-000000000003';

set local role authenticated;   -- same claims as above: the copied token
select is(public.am_i_admin(), false, 'signed-out token: am_i_admin is false');
select is_empty($$select title from public.reading$$,
                'signed-out token: reading is hidden');
select is_empty($$select id from public.contact_message$$,
                'signed-out token: contact messages are hidden');
select is_empty($$update public.contact_message set read_at = now()
                  where id = 'bbbbbbbb-0000-4000-8000-000000000001' returning id$$,
                'signed-out token: PATCH contact_message changes 0 rows');
select is_empty($$update public.reading set page = 7 where id = 1 returning page$$,
                'signed-out token: PATCH reading changes 0 rows');

-- A token with no session_id claim at all is not admin.
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}';
select is(public.am_i_admin(), false, 'token without session_id: not admin');

-- The admin's sub with someone else's live session is not admin.
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated","session_id":"dddddddd-0000-4000-8000-000000000002"}';
select is(public.am_i_admin(), false, 'admin sub + another user''s session: not admin');

reset role;
select is((select page from public.reading), 3, 'signed-out PATCH left the page alone');

-- ---------------------------------------------------------------------------
-- 5. Service role: server reads + rate limiter (16)
-- Rate limiter rules (migration 20261221100000_rate_allowed.sql): per IP
-- counts every attempt (blocked too); the global cap counts allowed only.
-- ---------------------------------------------------------------------------
select col_not_null('public', 'contact_attempt', 'allowed', 'contact_attempt.allowed is not null');

set local role service_role;

select results_eq($$select (payload->>'rating')::int from public.live_snapshot where key = 'test-feed'$$,
                  array[1500], 'server reads live_snapshot');
select results_eq($$select title from public.reading$$, array['Next Book'],
                  'server reads reading');
select throws_ok($$delete from public.reading$$, '42501', null, 'server cannot delete reading');

select ok(public.contact_rate_hit(repeat('a', 64), 600, 5, 7), 'attempt 1 allowed');
select ok(public.contact_rate_hit(repeat('a', 64), 600, 5, 7), 'attempt 2 allowed');
select ok(public.contact_rate_hit(repeat('a', 64), 600, 5, 7), 'attempt 3 allowed');
select ok(public.contact_rate_hit(repeat('a', 64), 600, 5, 7), 'attempt 4 allowed');
select ok(public.contact_rate_hit(repeat('a', 64), 600, 5, 7), 'attempt 5 allowed');
select is(public.contact_rate_hit(repeat('a', 64), 600, 5, 7), false,
          'attempt 6 from the same ip is blocked');
select is(public.contact_rate_hit(repeat('a', 64), 600, 5, 7), false,
          'attempt 7 from the same ip is still blocked (blocked attempts count per ip)');
select results_eq($$select allowed from public.contact_attempt where ip_hash = repeat('a', 64) order by id$$,
                  array[true, true, true, true, true, false, false],
                  'each attempt is recorded with its verdict');
select ok(public.contact_rate_hit(repeat('b', 64), 600, 5, 7),
          'another ip is allowed (6 of 7 allowed overall)');
select ok(public.contact_rate_hit(repeat('c', 64), 600, 5, 7),
          'blocked attempts do not use the global budget (7 of 7 allowed)');
select is(public.contact_rate_hit(repeat('f', 64), 600, 5, 7), false,
          'global cap blocks the 8th allowed attempt in the window');
select throws_ok($$delete from public.contact_attempt$$, '42501', null,
                 'service role cannot delete attempts (only the purge does)');

reset role;

-- ---------------------------------------------------------------------------
-- 6. Nightly purges + cron (7)
-- ---------------------------------------------------------------------------
insert into public.contact_attempt (ip_hash, created_at)
values (repeat('d', 64), now() - interval '25 hours');

select is(private.purge_contact_attempts(), 1, 'attempt purge removes only rows older than 1 day');
select is((select count(*)::int from public.contact_attempt), 10, 'recent attempts are kept');

insert into public.contact_message (id, created_at, name, email, message, ip_hash, status)
values
  ('cccccccc-0000-4000-8000-000000000001', now() - interval '31 days', 'Old Spam',
   'spam@example.test', 'old spam message', repeat('e', 64), 'spam'),
  ('cccccccc-0000-4000-8000-000000000002', now() - interval '29 days', 'New Spam',
   'spam@example.test', 'recent spam message', repeat('e', 64), 'spam'),
  ('cccccccc-0000-4000-8000-000000000003', now() - interval '90 days', 'Old Real',
   'real@example.test', 'old real message', repeat('e', 64), 'sent');

select is(private.purge_spam_messages(), 1, 'spam purge removes exactly one row');
select is_empty($$select 1 from public.contact_message
                  where id = 'cccccccc-0000-4000-8000-000000000001'$$,
                'spam older than 30 days is deleted');
select isnt_empty($$select 1 from public.contact_message
                    where id = 'cccccccc-0000-4000-8000-000000000002'$$,
                  'spam younger than 30 days is kept');
select isnt_empty($$select 1 from public.contact_message
                    where id = 'cccccccc-0000-4000-8000-000000000003'$$,
                  'old non-spam messages are kept');
select results_eq($$select command from cron.job where jobname = 'nightly-cleanup'$$,
                  array['select private.purge_contact_attempts(), private.purge_spam_messages()'],
                  'nightly job runs both purges');

-- ---------------------------------------------------------------------------
-- 7. Constraints (as postgres, which skips RLS) (13)
-- ---------------------------------------------------------------------------
select throws_ok($$insert into public.contact_message (name, email, message, ip_hash)
                   values ('x', 'x@example.test', 'hello there world', '203.0.113.7')$$,
                 '23514', null, 'a raw IP cannot be stored as ip_hash');
select throws_ok($$insert into public.contact_message (name, email, message, ip_hash)
                   values (repeat('n', 81), 'x@example.test', 'hello there world', repeat('a', 64))$$,
                 '23514', null, 'name longer than 80 is rejected');
select throws_ok($$insert into public.contact_message (name, email, message, ip_hash)
                   values (E'Evil\r\nBcc: x', 'x@example.test', 'hello there world', repeat('a', 64))$$,
                 '23514', null, 'a name with a line break is rejected');
select throws_ok($$insert into public.contact_message (name, email, message, ip_hash)
                   values ('x', repeat('e', 250) || '@x.io', 'hello there world', repeat('a', 64))$$,
                 '23514', null, 'email longer than 254 is rejected');
select throws_ok($$insert into public.contact_message (name, email, message, ip_hash)
                   values ('x', 'x@example.test', repeat('m', 4001), repeat('a', 64))$$,
                 '23514', null, 'message longer than 4000 is rejected');
select lives_ok($$insert into public.contact_message (name, email, message, ip_hash)
                  values ('x', 'x@example.test', repeat(U&'\+01F600', 5), repeat('a', 64))$$,
                'a 5-emoji message (10 UTF-16 units, valid for zod) is kept');
select throws_ok($$insert into public.contact_message (name, email, message, ip_hash, status)
                   values ('x', 'x@example.test', 'hello there world', repeat('a', 64), 'deleted')$$,
                 '23514', null, 'unknown status is rejected');
select throws_ok($$insert into public.reading (id, title, author, page, total_pages, note)
                   values (2, 'Second', 'Book', 1, 2, 'x')$$,
                 '23514', null, 'there can be only one reading row');
select throws_ok($$update public.reading set page = 201$$,
                 '23514', null, 'page cannot be past the last page');
select throws_ok($$update public.reading set note = repeat('t', 241)$$,
                 '23514', null, 'note longer than 240 is rejected');
select lives_ok($$update public.reading set note = repeat('t', 240)$$,
                'a 240-character note is fine');
select throws_ok($$insert into public.live_snapshot (key, ok, error) values ('bad-feed', true, null)$$,
                 '23514', null, 'ok = true needs a payload');
select throws_ok($$insert into public.live_snapshot (key, payload, fetched_at) values ('bad-feed', '[1,2]', now())$$,
                 '23514', null, 'payload must be a JSON object');

select * from finish();
rollback;
