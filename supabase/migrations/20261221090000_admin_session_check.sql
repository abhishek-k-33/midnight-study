-- =============================================================================
-- The Midnight Study: step 7 admin hardening (design/m7/ADMIN.md section 6)
--
-- Problem: signing out deletes the user's row in auth.sessions, but the access
-- token (JWT) stays valid until it expires (1 hour by default). PostgREST only
-- checks the signature and exp, so a copied token would still pass
-- am_i_admin() and the admin RLS policies after sign-out.
--
-- Fix: is_admin() now also requires the token's session to still exist in
-- auth.sessions and to belong to the same user. Signing out (or revoking the
-- session in the dashboard) ends admin access at once, for both the /admin
-- gate (public.am_i_admin) and every RLS policy that calls is_admin().
--
-- Everything else about the function is unchanged: same signature, language
-- sql, stable, SECURITY DEFINER (it reads auth.identities, auth.sessions and
-- private.admin, which authenticated cannot read), search_path pinned to ''.
--
-- Safe to run on a live project: CREATE OR REPLACE swaps the body in place,
-- takes no table locks and keeps the owner, the privileges and every policy
-- and function (am_i_admin) that depends on it. The grants are re-stated
-- below anyway so the result never depends on what was there before.
--
-- Rollback: re-run the "create function private.is_admin()" block from
-- 20261220120000_init.sql as "create or replace function" (same grants).
-- =============================================================================

create or replace function private.is_admin()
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
  )
  -- The token's session must still be live. Supabase puts the session id in
  -- every access token as the "session_id" claim. A token with no session_id
  -- gives null here, which matches nothing, so the answer is false.
  and exists (
    select 1
    from auth.sessions s
    where s.id = nullif((select auth.jwt()) ->> 'session_id', '')::uuid
      and s.user_id = (select auth.uid())
  );
$$;

comment on function private.is_admin() is
  'True when the signed-in user is linked to a GitHub account listed in private.admin '
  'and the token''s session (session_id claim) still exists in auth.sessions.';

-- Same grants as the init migration.
revoke all on function private.is_admin() from public, anon, authenticated, service_role;
grant execute on function private.is_admin() to authenticated;
