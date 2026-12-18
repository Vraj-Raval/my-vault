alter table public.tasks add unique (user_id, id);
alter table public.events add unique (user_id, id);

alter table public.notes
  add column project_id uuid,
  add column task_id uuid,
  add column event_id uuid,
  add foreign key (user_id, project_id) references public.projects(user_id, id) on delete set null (project_id),
  add foreign key (user_id, task_id) references public.tasks(user_id, id) on delete set null (task_id),
  add foreign key (user_id, event_id) references public.events(user_id, id) on delete set null (event_id);

-- One transaction. Parent records must exist before their dependents.
create function public.restore_vault(archive jsonb) returns integer
language plpgsql security invoker set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
  relation_name text;
  added integer;
  total integer := 0;
begin
  if owner_id is null or (archive->>'version')::int is distinct from 5 then
    raise exception 'Invalid archive';
  end if;

  foreach relation_name in array array['projects','tasks','events','notes','money_entries'] loop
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
