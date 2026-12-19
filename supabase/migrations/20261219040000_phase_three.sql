alter table public.notes add unique (user_id, id);

create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  title text not null check (length(btrim(title)) between 1 and 180),
  target integer not null check (target between 1 and 7),
  routine text not null default '' check (length(routine) <= 1000),
  unique (user_id, id)
);

create trigger habits_updated before update on public.habits
for each row execute function public.set_updated_at();
alter table public.habits enable row level security;
revoke all on public.habits from anon;
grant select, insert, update, delete on public.habits to authenticated;
create policy "Manage own habits" on public.habits for all to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create table public.habit_checks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  habit_id uuid not null,
  check_date date not null,
  unique (user_id, habit_id, check_date),
  foreign key (user_id, habit_id) references public.habits(user_id, id) on delete cascade
);

create trigger habit_checks_updated before update on public.habit_checks
for each row execute function public.set_updated_at();
alter table public.habit_checks enable row level security;
revoke all on public.habit_checks from anon;
grant select, insert, update, delete on public.habit_checks to authenticated;
create policy "Manage own habit_checks" on public.habit_checks for all to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create table public.learning_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  title text not null check (length(btrim(title)) between 1 and 180),
  kind text not null check (kind in ('Book','Course','Skill')),
  progress integer not null check (progress between 0 and 100),
  next_step text not null default '' check (length(next_step) <= 1000),
  note_id uuid,
  foreign key (user_id, note_id) references public.notes(user_id, id) on delete set null (note_id)
);

create trigger learning_items_updated before update on public.learning_items
for each row execute function public.set_updated_at();
alter table public.learning_items enable row level security;
revoke all on public.learning_items from anon;
grant select, insert, update, delete on public.learning_items to authenticated;
create policy "Manage own learning_items" on public.learning_items for all to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create table public.weekly_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  week_start date not null check (extract(isodow from week_start) = 1),
  reflection text not null default '' check (length(reflection) <= 5000),
  priorities text not null default '' check (length(priorities) <= 3000),
  unique (user_id, week_start)
);

create trigger weekly_reviews_updated before update on public.weekly_reviews
for each row execute function public.set_updated_at();
alter table public.weekly_reviews enable row level security;
revoke all on public.weekly_reviews from anon;
grant select, insert, update, delete on public.weekly_reviews to authenticated;
create policy "Manage own weekly_reviews" on public.weekly_reviews for all to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create index learning_owner on public.learning_items(user_id, id);

create function public.restore_vault_v10(archive jsonb) returns integer
language plpgsql security invoker set search_path = '' as $$
declare
  total integer;
  added integer;
  relation_name text;
begin
  if auth.uid() is null or (archive->>'version')::int is distinct from 10 then
    raise exception 'Invalid archive';
  end if;
  total := public.restore_vault_v9(archive || '{"version":9}'::jsonb);
  foreach relation_name in array array['habits','habit_checks','learning_items','weekly_reviews'] loop
    if jsonb_typeof(archive->relation_name) is distinct from 'array' or exists (
      select 1 from jsonb_array_elements(archive->relation_name) item
      where (item->>'user_id')::uuid is distinct from auth.uid()
    ) then
      raise exception 'Invalid owner or table';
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

revoke execute on function public.restore_vault_v10(jsonb) from public, anon;
grant execute on function public.restore_vault_v10(jsonb) to authenticated;
