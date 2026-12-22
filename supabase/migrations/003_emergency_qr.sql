create extension if not exists pgcrypto;

create table if not exists public.emergency_cards (
  user_id uuid primary key references auth.users (id) on delete cascade,
  public_token text not null unique
    default replace(translate(encode(gen_random_bytes(24), 'base64'), '+/', '-_'), '=', '')
    check (public_token ~ '^[A-Za-z0-9_-]{22,64}$'),
  is_enabled boolean not null default false,
  display_name text check (display_name is null or char_length(display_name) <= 80),
  blood_group text check (
    blood_group is null
    or blood_group in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')
  ),
  ice_contacts jsonb not null default '[]'::jsonb check (
    jsonb_typeof(ice_contacts) = 'array'
    and jsonb_array_length(ice_contacts) <= 2
  ),
  allergies text check (allergies is null or char_length(allergies) <= 300),
  conditions text check (conditions is null or char_length(conditions) <= 300),
  medications text check (medications is null or char_length(medications) <= 300),
  emergency_note text check (emergency_note is null or char_length(emergency_note) <= 400),
  show_display_name boolean not null default false,
  show_blood_group boolean not null default false,
  show_ice_contacts boolean not null default false,
  show_allergies boolean not null default false,
  show_conditions boolean not null default false,
  show_medications boolean not null default false,
  show_emergency_note boolean not null default false,
  consent_accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not is_enabled or consent_accepted_at is not null)
);

create or replace function public.set_emergency_cards_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_emergency_cards_updated_at on public.emergency_cards;
create trigger trg_emergency_cards_updated_at
  before update on public.emergency_cards
  for each row execute procedure public.set_emergency_cards_updated_at();

alter table public.emergency_cards enable row level security;

revoke all on table public.emergency_cards from anon;

drop policy if exists "emergency_cards_select_own" on public.emergency_cards;
create policy "emergency_cards_select_own"
  on public.emergency_cards for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "emergency_cards_insert_own" on public.emergency_cards;
create policy "emergency_cards_insert_own"
  on public.emergency_cards for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "emergency_cards_update_own" on public.emergency_cards;
create policy "emergency_cards_update_own"
  on public.emergency_cards for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "emergency_cards_delete_own" on public.emergency_cards;
create policy "emergency_cards_delete_own"
  on public.emergency_cards for delete
  to authenticated
  using (auth.uid() = user_id);

create or replace function public.get_public_emergency_card(p_token text)
returns table (
  display_name text,
  blood_group text,
  ice_contacts jsonb,
  allergies text,
  conditions text,
  medications text,
  emergency_note text,
  updated_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{22,64}$' then
    return;
  end if;

  return query
  select
    case when ec.show_display_name then ec.display_name else null end,
    case when ec.show_blood_group then ec.blood_group else null end,
    case when ec.show_ice_contacts then ec.ice_contacts else null end,
    case when ec.show_allergies then ec.allergies else null end,
    case when ec.show_conditions then ec.conditions else null end,
    case when ec.show_medications then ec.medications else null end,
    case when ec.show_emergency_note then ec.emergency_note else null end,
    ec.updated_at
  from public.emergency_cards ec
  where ec.public_token = p_token
    and ec.is_enabled = true
  limit 1;
end;
$$;

revoke all on function public.get_public_emergency_card(text) from public;
grant execute on function public.get_public_emergency_card(text) to anon, authenticated;

create or replace function public.regenerate_emergency_token()
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_token text;
  v_updated text;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  v_token := replace(translate(encode(gen_random_bytes(24), 'base64'), '+/', '-_'), '=', '');

  update public.emergency_cards
  set public_token = v_token,
      updated_at = now()
  where user_id = v_uid
  returning public_token into v_updated;

  if v_updated is null then
    raise exception 'Emergency card not found' using errcode = 'P0002';
  end if;

  return v_updated;
end;
$$;

revoke all on function public.regenerate_emergency_token() from public;
grant execute on function public.regenerate_emergency_token() to authenticated;
