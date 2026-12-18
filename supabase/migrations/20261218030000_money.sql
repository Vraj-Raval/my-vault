create table public.money_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('income', 'expense', 'budget')),
  category text not null check (length(btrim(category)) between 1 and 80),
  description text not null default '' check (length(description) <= 500),
  entry_date date not null,
  currency text not null check (currency in ('INR', 'USD', 'EUR', 'GBP')),
  amount_minor bigint not null check (amount_minor between 1 and 999999999999),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (kind <> 'budget' or extract(day from entry_date) = 1)
);

create index money_entries_owner_date on public.money_entries(user_id, entry_date desc, id);
create unique index money_monthly_category on public.money_entries
  (user_id, currency, entry_date, lower(btrim(category))) where kind = 'budget';

create trigger money_set_updated_at before update on public.money_entries
for each row execute function public.set_updated_at();

alter table public.money_entries enable row level security;
revoke all on public.money_entries from anon;
grant select, insert, update, delete on public.money_entries to authenticated;
create policy "Manage own money entries" on public.money_entries for all to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
