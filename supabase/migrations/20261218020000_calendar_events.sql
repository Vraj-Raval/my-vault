create table public.events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (length(btrim(title)) between 1 and 250),
  details text not null default '' check (length(details) <= 5000),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  reminder_minutes integer check (reminder_minutes in (0, 15, 60, 1440)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index events_owner_start on public.events(user_id, starts_at);
create trigger events_set_updated_at before update on public.events
for each row execute function public.set_updated_at();

alter table public.events enable row level security;
revoke all on public.events from anon;
grant select, insert, update, delete on public.events to authenticated;
create policy "Manage own events" on public.events for all to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
