-- Sample data for LOCAL development only (`supabase db reset` runs this).
-- Do not run it on the real project: `supabase db push` skips it by default.
-- Everything here is made up. No real people, emails or IP addresses.

-- The "Currently reading" book (same placeholder as content/reading.ts).
insert into public.reading (id, title, author, page, total_pages, note, isbn)
values (
  1,
  'The book I''m reading',
  'Its author',
  214,
  380,
  'A line or two on what I think so far goes here.',
  null
)
on conflict (id) do nothing;

-- A Chess.com snapshot that looks like the last good fetch was 3 hours ago,
-- and the latest check failed (so the site should show "LAST SEEN 3H AGO").
insert into public.live_snapshot (key, payload, fetched_at, checked_at, ok, error)
values (
  'chesscom',
  jsonb_build_object(
    'rapid', jsonb_build_object('rating', 1840),
    'lastGame', jsonb_build_object(
      'opponent', 'sample-opponent',
      'result', '1-0',
      'opening', 'Italian Game'
    )
  ),
  now() - interval '3 hours',
  now() - interval '5 minutes',
  false,
  'sample: upstream timed out after 3000 ms'
)
on conflict (key) do nothing;

-- Contact messages in each state. ip_hash is a plain sha256 of a dummy string
-- (the app uses HMAC-SHA256), only
-- shaped like the real thing (64 hex chars).
insert into public.contact_message
  (id, created_at, name, email, message, status, resend_id, error_kind, ip_hash, user_agent, read_at)
values
  ('00000000-0000-4000-8000-000000000001', now() - interval '2 days',
   'Sample Visitor', 'visitor@example.com',
   'Hello! This is a sample message that was emailed and already read.',
   'sent', 'sample-resend-id-1', null,
   encode(sha256('sample-ip-1'::bytea), 'hex'), 'SampleBrowser/1.0', now() - interval '1 day'),
  ('00000000-0000-4000-8000-000000000002', now() - interval '3 hours',
   'Another Sample', 'another@example.org',
   'A sample message that is saved but not read yet.',
   'received', null, null,
   encode(sha256('sample-ip-2'::bytea), 'hex'), null, null),
  ('00000000-0000-4000-8000-000000000003', now() - interval '1 hour',
   'Sample Sender', 'sender@example.net',
   'A sample message whose email failed to send.',
   'failed', null, 'sample_timeout',
   encode(sha256('sample-ip-3'::bytea), 'hex'), null, null),
  ('00000000-0000-4000-8000-000000000004', now() - interval '30 minutes',
   'Spam Bot', 'bot@example.com',
   'Sample spam caught by the honeypot.',
   'spam', null, 'honeypot',
   encode(sha256('sample-ip-4'::bytea), 'hex'), 'SampleBot/0.1', null),
  -- Old spam: the nightly job deletes spam older than 30 days.
  ('00000000-0000-4000-8000-000000000005', now() - interval '40 days',
   'Old Spam Bot', 'oldbot@example.com',
   'Sample spam old enough to be purged.',
   'spam', null, 'timing',
   encode(sha256('sample-ip-5'::bytea), 'hex'), 'SampleBot/0.1', null)
on conflict (id) do nothing;

-- Rate-limit log: one fresh attempt, one old enough to be purged.
insert into public.contact_attempt (ip_hash, created_at)
values
  (encode(sha256('sample-ip-2'::bytea), 'hex'), now() - interval '3 hours'),
  (encode(sha256('sample-ip-old'::bytea), 'hex'), now() - interval '2 days');

-- No admin row here: add your own GitHub id by hand (see supabase/README.md).
