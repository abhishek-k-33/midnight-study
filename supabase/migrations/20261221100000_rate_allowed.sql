-- =============================================================================
-- The Midnight Study: contact rate limit, global budget fix
--
-- Problem: contact_rate_hit recorded blocked attempts and counted them in the
-- GLOBAL window too. One sender hammering the form (or a few rotating IPs)
-- filled the 30-per-10-minutes budget with their own blocked attempts and
-- locked everyone else out for as long as they kept going.
--
-- Fix:
--   * contact_attempt.allowed: the verdict each attempt got.
--   * contact_rate_hit counts first, then inserts the attempt with its verdict.
--   * Per IP: counts ALL of that IP's attempts (blocked ones too), so a sender
--     who keeps hammering stays blocked until they stop for a window.
--   * Global: counts only ALLOWED attempts, so blocked noise never uses up
--     the budget that guards the email quota.
--
-- Same signature, defaults, language, volatility, search_path and grants as
-- 20261220120000_init.sql. (It was not SECURITY DEFINER there and is not here:
-- only service_role calls it, and service_role has the table grants it needs.)
-- =============================================================================

alter table public.contact_attempt
  add column allowed boolean not null default true;
comment on column public.contact_attempt.allowed is
  'The verdict contact_rate_hit gave this attempt. Only allowed attempts count toward the global cap.';

-- Global window count over allowed attempts only.
create index contact_attempt_allowed_created_at_idx
  on public.contact_attempt (created_at)
  where allowed;

create or replace function public.contact_rate_hit(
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
  v_since   timestamptz;
  v_ip      integer;
  v_global  integer;
  v_allowed boolean;
begin
  if p_window_seconds is null or p_window_seconds not between 1 and 86400 then
    raise exception 'p_window_seconds must be between 1 and 86400' using errcode = '22023';
  end if;
  if p_max_per_ip is null or p_max_per_ip < 1 or p_max_global is null or p_max_global < 1 then
    raise exception 'limits must be >= 1' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('public.contact_rate_hit', 0));

  v_since := now() - make_interval(secs => p_window_seconds);

  -- Counts BEFORE this attempt is recorded.
  select count(*) into v_ip
  from public.contact_attempt
  where ip_hash = p_ip_hash and created_at > v_since;

  select count(*) into v_global
  from public.contact_attempt
  where allowed and created_at > v_since;

  v_allowed := v_ip < p_max_per_ip and v_global < p_max_global;

  insert into public.contact_attempt (ip_hash, allowed) values (p_ip_hash, v_allowed);

  return v_allowed;
end;
$$;
comment on function public.contact_rate_hit(text, integer, integer, integer) is
  'Records a contact attempt and returns true if it is within the per-IP limit (all attempts) and the global limit (allowed attempts only).';

-- CREATE OR REPLACE keeps the existing privileges; restated so this file
-- alone shows them (identical to the init migration).
revoke all on function public.contact_rate_hit(text, integer, integer, integer)
  from public, anon, authenticated;
grant execute on function public.contact_rate_hit(text, integer, integer, integer) to service_role;
