create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id)
);

create unique index projects_owner_name on public.projects (user_id, lower(btrim(name)));
create trigger projects_set_updated_at before update on public.projects
for each row execute function public.set_updated_at();

alter table public.projects enable row level security;
revoke all on public.projects from anon;
grant select, insert, update, delete on public.projects to authenticated;
create policy "Manage own projects" on public.projects for all to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

alter table public.tasks
  add column project_id uuid,
  add column recurrence text not null default 'none' check (recurrence in ('none','daily','weekly','monthly')),
  add column repeat_zone text not null default 'UTC',
  add column repeat_day smallint check (repeat_day between 1 and 31),
  add constraint repeat_requires_due check (recurrence = 'none' or due_at is not null),
  add constraint tasks_owner_project foreign key (user_id, project_id)
    references public.projects(user_id, id) on delete set null (project_id);

create index tasks_owner_project on public.tasks(user_id, project_id);

-- Keep the completed occurrence as history. Only the next open occurrence repeats.
create function public.schedule_next_task() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  local_due timestamp;
  next_due timestamp;
begin
  if new.recurrence = 'none' then
    new.repeat_day := null;
    return new;
  end if;
  if new.due_at is null then
    raise exception 'Repeating tasks need a due date';
  end if;
  local_due := new.due_at at time zone new.repeat_zone;
  if new.recurrence <> 'monthly' then
    new.repeat_day := null;
  elsif new.repeat_day is null or (tg_op = 'UPDATE' and
    (new.due_at is distinct from old.due_at or new.repeat_zone is distinct from old.repeat_zone)) then
    new.repeat_day := extract(day from local_due);
  end if;
  if new.status <> 'done' then
    return new;
  end if;

  if new.recurrence = 'monthly' then
    next_due := date_trunc('month', local_due) + interval '1 month';
    next_due := least(next_due + (new.repeat_day - 1) * interval '1 day',
      next_due + interval '1 month - 1 day') + (local_due - date_trunc('day', local_due));
  else
    next_due := local_due + case new.recurrence when 'daily' then interval '1 day' else interval '7 days' end;
  end if;
  insert into public.tasks (user_id, project_id, title, description, priority, due_at, recurrence, repeat_zone, repeat_day)
  values (new.user_id, new.project_id, new.title, new.description, new.priority,
    next_due at time zone new.repeat_zone, new.recurrence, new.repeat_zone, new.repeat_day);
  new.recurrence := 'none';
  new.repeat_day := null;
  return new;
end;
$$;

create trigger tasks_schedule_next before insert or update on public.tasks
for each row execute function public.schedule_next_task();
