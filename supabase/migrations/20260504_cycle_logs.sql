create table if not exists public.fertility_lifestyle_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null,
  bbt_celsius numeric,
  cervical_mucus text check (cervical_mucus in ('dry','sticky','creamy','watery','eggwhite')),
  had_sex boolean,
  libido int check (libido between 1 and 5),
  sleep_hours numeric,
  water_liters numeric,
  created_at timestamptz not null default now()
);

create table if not exists public.medication_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null,
  medication text not null,
  dose text,
  reminder_enabled boolean,
  created_at timestamptz not null default now()
);

create table if not exists public.environmental_observations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  obs_date date not null,
  pm25 numeric not null,
  notes text,
  created_at timestamptz not null default now()
);

alter table public.fertility_lifestyle_logs enable row level security;
alter table public.medication_logs enable row level security;
alter table public.environmental_observations enable row level security;

drop policy if exists "fertility_logs_owner" on public.fertility_lifestyle_logs;
create policy "fertility_logs_owner" on public.fertility_lifestyle_logs
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "medication_logs_owner" on public.medication_logs;
create policy "medication_logs_owner" on public.medication_logs
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "environment_logs_owner" on public.environmental_observations;
create policy "environment_logs_owner" on public.environmental_observations
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'fertility_lifestyle_logs'
  ) then
    alter publication supabase_realtime add table public.fertility_lifestyle_logs;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'medication_logs'
  ) then
    alter publication supabase_realtime add table public.medication_logs;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'environmental_observations'
  ) then
    alter publication supabase_realtime add table public.environmental_observations;
  end if;
end
$$;
