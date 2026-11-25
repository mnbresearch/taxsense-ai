-- Migration 0015: Personalisation Engine & 4-Level Configuration Hierarchy
-- MNB Research Personalization Architecture for TaxSense AI

-- 1. User Preferences Table (Level 3 - Individual User Configuration)
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  persona text not null default 'salaried',
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- RLS: Owner-only access
alter table public.user_preferences enable row level security;

create policy "Users can read own preferences"
  on public.user_preferences for select
  using (auth.uid() = user_id);

create policy "Users can insert own preferences"
  on public.user_preferences for insert
  with check (auth.uid() = user_id);

create policy "Users can update own preferences"
  on public.user_preferences for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own preferences"
  on public.user_preferences for delete
  using (auth.uid() = user_id);

-- 2. Workspace Configs Table (Level 2 - Workspace / Department Configuration)
create table if not exists public.workspace_configs (
  id uuid primary key default uuid_generate_v4(),
  org_id uuid,
  name text not null,
  department text,
  enabled_modules text[] not null default '{}',
  default_layout_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.workspace_configs enable row level security;

create policy "Authenticated users can read workspace configs"
  on public.workspace_configs for select
  using (auth.role() = 'authenticated');

-- 3. Organisation Configs Table (Level 1 - Organisation Configuration)
create table if not exists public.org_configs (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  enabled_modules text[] not null default '{}',
  default_persona text default 'salaried',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.org_configs enable row level security;

create policy "Authenticated users can read org configs"
  on public.org_configs for select
  using (auth.role() = 'authenticated');

-- Triggers for updated_at
create trigger user_preferences_touch before update on public.user_preferences
  for each row execute function public.touch_updated_at();

create trigger workspace_configs_touch before update on public.workspace_configs
  for each row execute function public.touch_updated_at();

create trigger org_configs_touch before update on public.org_configs
  for each row execute function public.touch_updated_at();
