create table public.ride_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('Bike','Odometer','Fuel','Service','Expense','Document','Reminder')),
  title text not null check (length(btrim(title)) between 1 and 180),
  entry_date date,
  odometer integer check (odometer between 0 and 9999999),
  model_year integer check (model_year between 1800 and 2200),
  registration text not null default '' check (length(registration) <= 80),
  garage text not null default '' check (length(garage) <= 150),
  litres numeric(9,3) check (litres > 0),
  amount_minor bigint check (amount_minor between 1 and 999999999999),
  currency text not null check (currency in ('INR','USD','EUR','GBP')),
  due_date date,
  due_km integer check (due_km between 1 and 9999999),
  done boolean not null default false,
  reference text not null default '' check (length(reference) <= 1000),
  notes text not null default '' check (length(notes) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (kind not in ('Fuel','Odometer','Service','Expense') or entry_date is not null),
  check (kind not in ('Bike','Fuel','Odometer','Service') or odometer is not null),
  check (kind <> 'Fuel' or litres is not null),
  check (kind not in ('Fuel','Expense') or amount_minor is not null),
  check (amount_minor is null or (entry_date is not null and kind in ('Fuel','Service','Expense'))),
  check (kind <> 'Reminder' or due_date is not null or due_km is not null)
);

create unique index one_bike_per_account on public.ride_entries(user_id) where kind = 'Bike';
create index ride_owner on public.ride_entries(user_id, entry_date desc, id);
create trigger ride_updated before update on public.ride_entries
for each row execute function public.set_updated_at();

alter table public.ride_entries enable row level security;
revoke all on public.ride_entries from anon;
grant select, insert, update, delete on public.ride_entries to authenticated;
create policy "Manage own bike records" on public.ride_entries for all to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create function public.restore_vault_v8(archive jsonb) returns integer
language plpgsql security invoker set search_path = '' as $$
declare
  total integer;
  added integer;
begin
  if auth.uid() is null or (archive->>'version')::int is distinct from 8
    or jsonb_typeof(archive->'ride_entries') is distinct from 'array'
    or exists (
      select 1 from jsonb_array_elements(archive->'ride_entries') item
      where (item->>'user_id')::uuid is distinct from auth.uid()
    ) then
    raise exception 'Invalid archive';
  end if;
  total := public.restore_vault_v7(archive || '{"version":7}'::jsonb);
  insert into public.ride_entries
    select * from jsonb_populate_recordset(null::public.ride_entries, archive->'ride_entries')
    on conflict (id) do nothing;
  get diagnostics added = row_count;
  return total + added;
end;
$$;

revoke execute on function public.restore_vault_v8(jsonb) from public, anon;
grant execute on function public.restore_vault_v8(jsonb) to authenticated;
