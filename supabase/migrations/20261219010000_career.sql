create table public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  company text not null check (length(btrim(company)) between 1 and 150),
  position text not null check (length(btrim(position)) between 1 and 150),
  stage text not null check (stage in ('Saved','Applied','Interview','Offer','Accepted','Rejected','Withdrawn')),
  applied_on date,
  contact text not null default '' check (length(contact) <= 250),
  resume text not null default '' check (length(resume) <= 1000),
  notes text not null default '' check (length(notes) <= 5000),
  event_id uuid,
  task_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (user_id, event_id) references public.events(user_id, id) on delete set null (event_id),
  foreign key (user_id, task_id) references public.tasks(user_id, id) on delete set null (task_id)
);

create index applications_owner on public.applications(user_id, updated_at desc, id);
create trigger applications_updated before update on public.applications
for each row execute function public.set_updated_at();

alter table public.applications enable row level security;
revoke all on public.applications from anon;
grant select, insert, update, delete on public.applications to authenticated;
create policy "Manage own applications" on public.applications for all to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Restore parents and applications together, preserving earlier clients.
create function public.restore_vault_v7(archive jsonb) returns integer
language plpgsql security invoker set search_path = '' as $$
declare
  total integer;
  added integer;
begin
  if auth.uid() is null or (archive->>'version')::int is distinct from 7
    or jsonb_typeof(archive->'applications') is distinct from 'array'
    or exists (
      select 1 from jsonb_array_elements(archive->'applications') item
      where (item->>'user_id')::uuid is distinct from auth.uid()
    ) then
    raise exception 'Invalid archive';
  end if;
  total := public.restore_vault(archive || '{"version":6}'::jsonb);
  insert into public.applications
    select * from jsonb_populate_recordset(null::public.applications, archive->'applications')
    on conflict (id) do nothing;
  get diagnostics added = row_count;
  return total + added;
end;
$$;

revoke execute on function public.restore_vault_v7(jsonb) from public, anon;
grant execute on function public.restore_vault_v7(jsonb) to authenticated;
