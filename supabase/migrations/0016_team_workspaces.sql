-- Migration 0016: Team Workspaces & Multi-User Collaboration for CA Practice Firms
-- Level 2 Workspace Configuration in Action

create table if not exists public.workspace_members (
  id uuid primary key default uuid_generate_v4(),
  workspace_id uuid not null references public.workspace_configs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('partner', 'senior_associate', 'associate', 'reviewer')),
  assigned_clients text[] default '{}',
  joined_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);

alter table public.workspace_members enable row level security;

-- Members can read their own workspace roster
create policy "Workspace members can view team roster"
  on public.workspace_members for select
  using (
    workspace_id in (
      select workspace_id from public.workspace_members where user_id = auth.uid()
    )
  );

-- Only partners can insert, update, or remove workspace members
create policy "Partners can manage workspace members"
  on public.workspace_members for all
  using (
    exists (
      select 1 from public.workspace_members
      where workspace_id = public.workspace_members.workspace_id
        and user_id = auth.uid()
        and role = 'partner'
    )
  );

create table if not exists public.workspace_invites (
  id uuid primary key default uuid_generate_v4(),
  workspace_id uuid not null references public.workspace_configs(id) on delete cascade,
  email text not null,
  role text not null check (role in ('partner', 'senior_associate', 'associate', 'reviewer')),
  invited_by uuid references auth.users(id) on delete set null,
  token text not null unique,
  expires_at timestamptz not null default now() + interval '7 days',
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked')),
  created_at timestamptz not null default now()
);

alter table public.workspace_invites enable row level security;

create policy "Workspace members can view invitations"
  on public.workspace_invites for select
  using (
    workspace_id in (
      select workspace_id from public.workspace_members where user_id = auth.uid()
    )
  );

create policy "Partners can create and cancel invitations"
  on public.workspace_invites for all
  using (
    exists (
      select 1 from public.workspace_members
      where workspace_id = public.workspace_invites.workspace_id
        and user_id = auth.uid()
        and role = 'partner'
    )
  );

-- Triggers for updated_at
create trigger workspace_members_touch before update on public.workspace_members
  for each row execute function public.touch_updated_at();
