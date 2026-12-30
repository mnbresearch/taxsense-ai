-- Migration 0018: due dates that look after themselves
--
-- 1. A person says what applies to them (TDS, GST, a company's forms) and is
--    reminded of that only.
-- 2. A firm keeps the same for each client, ticks what is done, and can have
--    the client emailed before each date.
-- 3. What was sent is kept, so a reminder is never repeated, and one missed on
--    a day the nightly job did not run goes out the next morning.
--
-- Safe to run more than once. Only the server reads and writes these tables.

alter table public.tax_reminders add column if not exists applies text[];
alter table public.tax_reminders add column if not exists state text;

create table if not exists public.client_dues (
  profile_id uuid primary key references public.tax_profiles(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  applies text[] not null default '{}',
  state text,
  email text,
  auto_remind boolean not null default false,
  updated_at timestamptz not null default now()
);
create index if not exists client_dues_owner_idx on public.client_dues (owner_id);

create table if not exists public.client_due_done (
  profile_id uuid not null references public.tax_profiles(id) on delete cascade,
  due_key text not null,
  done_at timestamptz not null default now(),
  done_by uuid references auth.users(id) on delete set null,
  primary key (profile_id, due_key)
);

create table if not exists public.reminder_sends (
  recipient text not null,
  source text not null,
  due_key text not null,
  stage text not null,
  sent_at timestamptz not null default now(),
  primary key (recipient, source, due_key, stage)
);
create index if not exists reminder_sends_sent_idx on public.reminder_sends (sent_at);

alter table public.client_dues enable row level security;
alter table public.client_due_done enable row level security;
alter table public.reminder_sends enable row level security;
revoke all on public.client_dues, public.client_due_done, public.reminder_sends from anon, authenticated;
grant select, insert, update, delete on public.client_dues, public.client_due_done, public.reminder_sends to service_role;

notify pgrst, 'reload schema';
