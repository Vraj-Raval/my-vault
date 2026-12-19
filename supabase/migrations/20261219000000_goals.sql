create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (length(btrim(title)) between 1 and 250),
  kind text not null check (kind in ('goal','wish')),
  target_date date,
  task_id uuid,
  currency text not null check (currency in ('INR','USD','EUR','GBP')),
  target_minor bigint check (target_minor between 1 and 999999999999),
  saved_minor bigint not null default 0 check (saved_minor between 0 and 999999999999),
  milestones jsonb not null default '[]' check (jsonb_typeof(milestones) = 'array'),
  done boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (user_id, task_id) references public.tasks(user_id, id) on delete set null (task_id)
);
create index goals_owner on public.goals(user_id, id);
create trigger goals_updated before update on public.goals
for each row execute function public.set_updated_at();

alter table public.goals enable row level security;
revoke all on public.goals from anon;
grant select, insert, update, delete on public.goals to authenticated;
create policy "Manage own goals" on public.goals for all to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create or replace function public.restore_vault(archive jsonb) returns integer
language plpgsql security invoker set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
  relation_name text;
  added integer;
  total integer := 0;
begin
  if archive->>'version' = '5' then
    archive := archive || '{"version":6,"goals":[]}'::jsonb;
  end if;
  if owner_id is null or (archive->>'version')::int is distinct from 6 then
    raise exception 'Invalid archive';
  end if;

  foreach relation_name in array array['projects','tasks','events','notes','money_entries','goals'] loop
    if jsonb_typeof(archive->relation_name) is distinct from 'array' or exists (
      select 1 from jsonb_array_elements(archive->relation_name) item
      where (item->>'user_id')::uuid is distinct from owner_id
    ) then
      raise exception 'Invalid owner or table';
    end if;
    if relation_name = 'tasks' and exists (
      select 1 from jsonb_array_elements(archive->'tasks') item
      where item->>'status' = 'done' and item->>'recurrence' <> 'none'
    ) then
      raise exception 'Invalid completed recurrence';
    end if;
    execute format(
      'insert into public.%1$I select * from jsonb_populate_recordset(null::public.%1$I, $1)
       on conflict (id) do nothing', relation_name
    ) using archive->relation_name;
    get diagnostics added = row_count;
    total := total + added;
  end loop;
  return total;
end;
$$;

revoke execute on function public.restore_vault(jsonb) from public, anon;
grant execute on function public.restore_vault(jsonb) to authenticated;
