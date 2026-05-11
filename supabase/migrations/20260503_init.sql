-- Extensions
create extension if not exists "pgcrypto";

-- Profile tied to auth.users
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cycle_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  period_start date not null,
  period_end date not null,
  flow_intensity text not null check (flow_intensity in ('none','light','medium','heavy')),
  spotting boolean not null default false,
  source text not null check (source in ('manual','scan')),
  created_at timestamptz not null default now()
);

create table if not exists public.symptom_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null,
  physical text[] not null default '{}',
  emotional text[] not null default '{}',
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.cycle_overrides (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  cycle_start_date date not null,
  reason text not null check (reason in ('illness','travel','stress','hospitalization','other')),
  notes text,
  exclude_from_prediction boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.inventory_states (
  user_id uuid primary key references auth.users(id) on delete cascade,
  pads int not null default 0,
  tampons int not null default 0,
  cups int not null default 0,
  low_stock_threshold int not null default 5,
  updated_at timestamptz not null default now()
);

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  gender_neutral_language boolean not null default true,
  disable_fertility_prompts boolean not null default false,
  disable_pregnancy_prompts boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.companion_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  body text not null,
  kind text not null check (kind in ('checkin','reminder')),
  stage text not null check (stage in ('menstrual','follicular','ovulation','luteal')),
  due_at timestamptz not null,
  delivered boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  text text not null,
  created_at timestamptz not null default now()
);

-- Trigger to create profile row on auth signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', ''))
  on conflict (id) do nothing;

  insert into public.inventory_states (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Enable RLS
alter table public.profiles enable row level security;
alter table public.cycle_entries enable row level security;
alter table public.symptom_logs enable row level security;
alter table public.cycle_overrides enable row level security;
alter table public.inventory_states enable row level security;
alter table public.user_preferences enable row level security;
alter table public.companion_notifications enable row level security;
alter table public.chat_messages enable row level security;

-- Owner policies
create policy "profiles_owner" on public.profiles
for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "cycle_entries_owner" on public.cycle_entries
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "symptom_logs_owner" on public.symptom_logs
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "cycle_overrides_owner" on public.cycle_overrides
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "inventory_owner" on public.inventory_states
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "preferences_owner" on public.user_preferences
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "notifications_owner" on public.companion_notifications
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "chat_owner" on public.chat_messages
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Storage bucket for flow scans/assets
insert into storage.buckets (id, name, public)
values ('flow-scans', 'flow-scans', false)
on conflict (id) do nothing;

create policy "flow_scans_owner_select" on storage.objects
for select using (bucket_id = 'flow-scans' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "flow_scans_owner_insert" on storage.objects
for insert with check (bucket_id = 'flow-scans' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "flow_scans_owner_update" on storage.objects
for update using (bucket_id = 'flow-scans' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "flow_scans_owner_delete" on storage.objects
for delete using (bucket_id = 'flow-scans' and auth.uid()::text = (storage.foldername(name))[1]);

-- Realtime publications
alter publication supabase_realtime add table public.cycle_entries;
alter publication supabase_realtime add table public.symptom_logs;
alter publication supabase_realtime add table public.companion_notifications;
alter publication supabase_realtime add table public.chat_messages;
