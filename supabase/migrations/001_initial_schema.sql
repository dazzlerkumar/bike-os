create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Rider',
  email text,
  currency text not null default 'INR',
  distance_unit text not null default 'km' check (distance_unit in ('km', 'mi')),
  volume_unit text not null default 'L' check (volume_unit in ('L', 'gal')),
  active_bike_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.bikes (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  nickname text not null,
  make text not null,
  model text not null,
  variant text,
  model_year integer,
  color text,
  purchase_date date,
  purchase_price numeric(12, 2),
  dealer_name text,
  start_odometer_km numeric(10, 1) not null default 0,
  status text not null default 'active' check (status in ('active', 'sold', 'archived')),
  identity_ids jsonb not null default '{}'::jsonb,
  specs jsonb not null default '{}'::jsonb,
  source_pdi_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.fuel_logs (
  id uuid primary key,
  bike_id uuid not null references public.bikes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  logged_at timestamptz not null,
  odometer_km numeric(10, 1) not null,
  litres numeric(8, 3) not null,
  price_per_litre numeric(8, 2) not null,
  total_cost numeric(10, 2) not null,
  is_full_tank boolean not null default true,
  missed_previous_fill boolean not null default false,
  fuel_grade text not null default 'regular' check (fuel_grade in ('regular', 'premium', 'e20')),
  station_name text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.pdi_snapshots (
  id uuid primary key,
  bike_id uuid not null references public.bikes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  original_pdi_id text not null,
  baseline_readings jsonb not null default '{}'::jsonb,
  flagged_issues jsonb not null default '[]'::jsonb,
  completed_at timestamptz not null,
  updated_at timestamptz not null default now()
);

create index if not exists idx_bikes_user_updated on public.bikes (user_id, updated_at desc);
create index if not exists idx_fuel_logs_bike_odo on public.fuel_logs (bike_id, odometer_km desc);
create index if not exists idx_fuel_logs_user_updated on public.fuel_logs (user_id, updated_at desc);
create index if not exists idx_pdi_snapshots_bike on public.pdi_snapshots (bike_id);

alter table public.profiles enable row level security;
alter table public.bikes enable row level security;
alter table public.fuel_logs enable row level security;
alter table public.pdi_snapshots enable row level security;

create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "bikes_select_own"
  on public.bikes for select
  using (auth.uid() = user_id);

create policy "bikes_insert_own"
  on public.bikes for insert
  with check (auth.uid() = user_id);

create policy "bikes_update_own"
  on public.bikes for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "bikes_delete_own"
  on public.bikes for delete
  using (auth.uid() = user_id);

create policy "fuel_logs_select_own"
  on public.fuel_logs for select
  using (auth.uid() = user_id);

create policy "fuel_logs_insert_own"
  on public.fuel_logs for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.bikes b
      where b.id = bike_id and b.user_id = auth.uid()
    )
  );

create policy "fuel_logs_update_own"
  on public.fuel_logs for update
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.bikes b
      where b.id = bike_id and b.user_id = auth.uid()
    )
  );

create policy "fuel_logs_delete_own"
  on public.fuel_logs for delete
  using (auth.uid() = user_id);

create policy "pdi_snapshots_select_own"
  on public.pdi_snapshots for select
  using (auth.uid() = user_id);

create policy "pdi_snapshots_insert_own"
  on public.pdi_snapshots for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.bikes b
      where b.id = bike_id and b.user_id = auth.uid()
    )
  );

create policy "pdi_snapshots_update_own"
  on public.pdi_snapshots for update
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.bikes b
      where b.id = bike_id and b.user_id = auth.uid()
    )
  );

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(coalesce(new.email, 'Rider'), '@', 1)),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
