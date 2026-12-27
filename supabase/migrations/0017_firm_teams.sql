-- Migration 0017: firm teams that are real
--
-- Migration 0016 made the tables, but nothing used them: the Team Workspace
-- window read an example list kept in the server's memory. Its policies also
-- read the table they protect, so Postgres refused every query with "infinite
-- recursion detected in policy". This gives a firm an owner, makes the roster
-- readable by its own members only, and leaves every change to the server,
-- which checks the person's role first.
--
-- Safe to run more than once.

alter table public.workspace_configs add column if not exists owner_id uuid references auth.users(id) on delete cascade;
create unique index if not exists workspace_configs_owner_key on public.workspace_configs (owner_id) where owner_id is not null;

alter table public.workspace_invites add column if not exists accepted_by uuid references auth.users(id) on delete set null;
alter table public.workspace_invites add column if not exists accepted_at timestamptz;
create unique index if not exists workspace_invites_one_pending on public.workspace_invites (workspace_id, lower(email)) where status = 'pending';
create index if not exists workspace_members_user_idx on public.workspace_members (user_id);

-- Runs as its owner, so asking it from a policy does not ask the policy again.
create or replace function public.is_workspace_member(p_workspace uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.workspace_members m where m.workspace_id = p_workspace and m.user_id = auth.uid());
$$;
revoke all on function public.is_workspace_member(uuid) from public, anon;
grant execute on function public.is_workspace_member(uuid) to authenticated, service_role;

drop policy if exists "Workspace members can view team roster" on public.workspace_members;
drop policy if exists "Partners can manage workspace members" on public.workspace_members;
drop policy if exists "Workspace members can view invitations" on public.workspace_invites;
drop policy if exists "Partners can create and cancel invitations" on public.workspace_invites;
drop policy if exists "Members read their roster" on public.workspace_members;
create policy "Members read their roster" on public.workspace_members for select using (public.is_workspace_member(workspace_id));
-- Invitations hold a sign-in secret (as a hash): the server alone reads them.

-- Any signed-in person could list every firm's name. Now only its own people.
drop policy if exists "Authenticated users can read workspace configs" on public.workspace_configs;
drop policy if exists "Members read their firm" on public.workspace_configs;
create policy "Members read their firm" on public.workspace_configs for select
  using (owner_id = auth.uid() or public.is_workspace_member(id));

revoke insert, update, delete on public.workspace_configs, public.workspace_members, public.workspace_invites from anon, authenticated;

notify pgrst, 'reload schema';
