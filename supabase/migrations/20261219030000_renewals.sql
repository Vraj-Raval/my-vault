create table public.renewals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('Subscription','Document')),
  title text not null check (length(btrim(title)) between 1 and 180),
  due_date date not null,
  anchor_day integer not null check (anchor_day between 1 and 31),
  frequency text not null check (frequency in ('Once','Weekly','Monthly','Quarterly','Yearly')),
  amount_minor bigint check (amount_minor between 1 and 999999999999),
  currency text not null check (currency in ('INR','USD','EUR','GBP')),
  active boolean not null default true,
  reference text not null default '' check (length(reference) <= 1000),
  notes text not null default '' check (length(notes) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (kind <> 'Subscription' or amount_minor is not null)
);

create index renewals_owner on public.renewals(user_id, due_date, id);
create trigger renewals_updated before update on public.renewals
for each row execute function public.set_updated_at();
alter table public.renewals enable row level security;
revoke all on public.renewals from anon;
grant select, insert, update, delete on public.renewals to authenticated;
create policy "Manage own renewals" on public.renewals for all to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Lock a single occurrence so retries cannot post the same charge twice.
create function public.complete_renewal(item_id uuid, expected_version timestamptz, paid_on date)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  item public.renewals%rowtype;
  next_month date;
  next_date date;
begin
  select * into strict item from public.renewals
    where id = item_id and user_id = auth.uid() and active and updated_at = expected_version
    for update;
  if item.amount_minor is not null then
    insert into public.money_entries(user_id, kind, category, description, entry_date, currency, amount_minor)
      values (item.user_id, 'expense',
        case when item.kind = 'Subscription' then 'Subscriptions' else 'Document renewals' end,
        item.title, paid_on, item.currency, item.amount_minor);
  end if;
  if item.frequency = 'Weekly' then
    next_date := item.due_date + 7;
  elsif item.frequency <> 'Once' then
    next_month := (date_trunc('month', item.due_date::timestamp) +
      case item.frequency when 'Monthly' then interval '1 month'
        when 'Quarterly' then interval '3 months' else interval '1 year' end)::date;
    next_date := least(next_month + (item.anchor_day - 1), (next_month + interval '1 month')::date - 1);
  end if;
  update public.renewals set active = next_date is not null, due_date = coalesce(next_date, item.due_date)
    where id = item.id and user_id = item.user_id;
end;
$$;
revoke execute on function public.complete_renewal(uuid,timestamptz,date) from public, anon;
grant execute on function public.complete_renewal(uuid,timestamptz,date) to authenticated;

create function public.restore_vault_v9(archive jsonb) returns integer
language plpgsql security invoker set search_path = '' as $$
declare
  total integer;
  added integer;
begin
  if auth.uid() is null or (archive->>'version')::int is distinct from 9
    or jsonb_typeof(archive->'renewals') is distinct from 'array'
    or exists (
      select 1 from jsonb_array_elements(archive->'renewals') item
      where (item->>'user_id')::uuid is distinct from auth.uid()
    ) then
    raise exception 'Invalid archive';
  end if;
  total := public.restore_vault_v8(archive || '{"version":8}'::jsonb);
  insert into public.renewals
    select * from jsonb_populate_recordset(null::public.renewals, archive->'renewals')
    on conflict (id) do nothing;
  get diagnostics added = row_count;
  return total + added;
end;
$$;

revoke execute on function public.restore_vault_v9(jsonb) from public, anon;
grant execute on function public.restore_vault_v9(jsonb) to authenticated;
