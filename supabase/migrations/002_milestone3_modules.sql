alter table public.bikes
  add column if not exists photo_data_url text;

create table if not exists public.service_items (
  id uuid primary key,
  bike_id uuid not null references public.bikes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  interval_km integer,
  interval_days integer,
  last_done_odometer_km numeric(10, 1),
  last_done_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.service_visits (
  id uuid primary key,
  bike_id uuid not null references public.bikes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  visit_date date not null,
  odometer_km numeric(10, 1) not null,
  workshop_name text,
  total_cost numeric(10, 2) not null default 0,
  notes text,
  items_done jsonb not null default '[]'::jsonb,
  bill_photo_data_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.expenses (
  id uuid primary key,
  bike_id uuid not null references public.bikes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  spent_at timestamptz not null,
  odometer_km numeric(10, 1),
  category text not null check (category in ('fuel', 'service', 'accessories', 'insurance', 'challan', 'parking', 'wash', 'puncture', 'toll', 'other')),
  amount numeric(10, 2) not null,
  note text,
  receipt_photo_data_url text,
  source text not null default 'manual' check (source in ('manual', 'fuel', 'service', 'wishlist')),
  source_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.documents (
  id uuid primary key,
  bike_id uuid not null references public.bikes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  doc_type text not null check (doc_type in ('insurance', 'puc', 'rc', 'dl', 'warranty', 'other')),
  title text not null,
  doc_number text,
  expiry_date date,
  attachment_data_url text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.wishlist_items (
  id uuid primary key,
  bike_id uuid not null references public.bikes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  estimated_price numeric(10, 2),
  actual_price numeric(10, 2),
  link text,
  priority text not null default 'medium' check (priority in ('high', 'medium', 'low')),
  status text not null default 'wishlist' check (status in ('wishlist', 'ordered', 'bought', 'installed')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_service_items_bike on public.service_items (bike_id);
create index if not exists idx_service_visits_bike on public.service_visits (bike_id, visit_date desc);
create index if not exists idx_expenses_bike_spent on public.expenses (bike_id, spent_at desc);
create index if not exists idx_documents_bike on public.documents (bike_id);
create index if not exists idx_wishlist_items_bike on public.wishlist_items (bike_id);

alter table public.service_items enable row level security;
alter table public.service_visits enable row level security;
alter table public.expenses enable row level security;
alter table public.documents enable row level security;
alter table public.wishlist_items enable row level security;

create policy "service_items_select_own" on public.service_items for select using (auth.uid() = user_id);
create policy "service_items_insert_own" on public.service_items for insert with check (auth.uid() = user_id and exists (select 1 from public.bikes b where b.id = bike_id and b.user_id = auth.uid()));
create policy "service_items_update_own" on public.service_items for update using (auth.uid() = user_id) with check (auth.uid() = user_id and exists (select 1 from public.bikes b where b.id = bike_id and b.user_id = auth.uid()));
create policy "service_items_delete_own" on public.service_items for delete using (auth.uid() = user_id);

create policy "service_visits_select_own" on public.service_visits for select using (auth.uid() = user_id);
create policy "service_visits_insert_own" on public.service_visits for insert with check (auth.uid() = user_id and exists (select 1 from public.bikes b where b.id = bike_id and b.user_id = auth.uid()));
create policy "service_visits_update_own" on public.service_visits for update using (auth.uid() = user_id) with check (auth.uid() = user_id and exists (select 1 from public.bikes b where b.id = bike_id and b.user_id = auth.uid()));
create policy "service_visits_delete_own" on public.service_visits for delete using (auth.uid() = user_id);

create policy "expenses_select_own" on public.expenses for select using (auth.uid() = user_id);
create policy "expenses_insert_own" on public.expenses for insert with check (auth.uid() = user_id and exists (select 1 from public.bikes b where b.id = bike_id and b.user_id = auth.uid()));
create policy "expenses_update_own" on public.expenses for update using (auth.uid() = user_id) with check (auth.uid() = user_id and exists (select 1 from public.bikes b where b.id = bike_id and b.user_id = auth.uid()));
create policy "expenses_delete_own" on public.expenses for delete using (auth.uid() = user_id);

create policy "documents_select_own" on public.documents for select using (auth.uid() = user_id);
create policy "documents_insert_own" on public.documents for insert with check (auth.uid() = user_id and exists (select 1 from public.bikes b where b.id = bike_id and b.user_id = auth.uid()));
create policy "documents_update_own" on public.documents for update using (auth.uid() = user_id) with check (auth.uid() = user_id and exists (select 1 from public.bikes b where b.id = bike_id and b.user_id = auth.uid()));
create policy "documents_delete_own" on public.documents for delete using (auth.uid() = user_id);

create policy "wishlist_items_select_own" on public.wishlist_items for select using (auth.uid() = user_id);
create policy "wishlist_items_insert_own" on public.wishlist_items for insert with check (auth.uid() = user_id and exists (select 1 from public.bikes b where b.id = bike_id and b.user_id = auth.uid()));
create policy "wishlist_items_update_own" on public.wishlist_items for update using (auth.uid() = user_id) with check (auth.uid() = user_id and exists (select 1 from public.bikes b where b.id = bike_id and b.user_id = auth.uid()));
create policy "wishlist_items_delete_own" on public.wishlist_items for delete using (auth.uid() = user_id);
