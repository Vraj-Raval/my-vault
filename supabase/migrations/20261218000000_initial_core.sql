-- First private records for My Vault. Add other product areas in later migrations.

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (length(btrim(title)) > 0),
  description text,
  status text not null default 'open' check (status in ('open', 'in_progress', 'done')),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  due_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index tasks_user_due_idx on public.tasks (user_id, due_at);
create index tasks_user_status_idx on public.tasks (user_id, status);

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (length(btrim(title)) > 0),
  content text not null default '',
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index notes_user_updated_idx on public.notes (user_id, updated_at desc);
create index notes_tags_idx on public.notes using gin (tags);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger tasks_set_updated_at
before update on public.tasks
for each row execute function public.set_updated_at();

create trigger notes_set_updated_at
before update on public.notes
for each row execute function public.set_updated_at();

alter table public.tasks enable row level security;
alter table public.notes enable row level security;

revoke all on public.tasks, public.notes from anon;
grant select, insert, update, delete on public.tasks, public.notes to authenticated;

create policy "Users read their tasks" on public.tasks
for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users add their tasks" on public.tasks
for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users update their tasks" on public.tasks
for update to authenticated using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
create policy "Users delete their tasks" on public.tasks
for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Users read their notes" on public.notes
for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users add their notes" on public.notes
for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users update their notes" on public.notes
for update to authenticated using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
create policy "Users delete their notes" on public.notes
for delete to authenticated using ((select auth.uid()) = user_id);

-- Files use a private bucket and a path beginning with the owner's user ID.
insert into storage.buckets (id, name, public, file_size_limit)
values ('private-files', 'private-files', false, 10485760)
on conflict (id) do nothing;

create policy "Users read their files" on storage.objects
for select to authenticated
using (bucket_id = 'private-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users add their files" on storage.objects
for insert to authenticated
with check (bucket_id = 'private-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users update their files" on storage.objects
for update to authenticated
using (bucket_id = 'private-files' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'private-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users delete their files" on storage.objects
for delete to authenticated
using (bucket_id = 'private-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
