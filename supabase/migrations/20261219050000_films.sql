-- Letterboxd-style Films & Watchlist table for My Vault.

create table public.films (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  title text not null check (length(btrim(title)) between 1 and 200),
  media_type text not null default 'movie' check (media_type in ('movie', 'series', 'documentary', 'anime')),
  director text not null default '' check (length(director) <= 120),
  release_year integer check (release_year is null or release_year between 1888 and 2100),
  genres text[] not null default '{}',
  poster_url text not null default '' check (length(poster_url) <= 500),
  status text not null default 'watchlist' check (status in ('watchlist', 'watching', 'watched')),
  rating numeric(2,1) check (rating is null or (rating >= 0.5 and rating <= 5.0 and mod((rating * 2)::numeric, 1) = 0)),
  liked boolean not null default false,
  rewatch boolean not null default false,
  watched_on date,
  review text not null default '' check (length(review) <= 5000)
);

create index films_user_status_idx on public.films (user_id, status, updated_at desc);
create index films_user_watched_idx on public.films (user_id, watched_on desc nulls last);

create trigger films_set_updated_at
before update on public.films
for each row execute function public.set_updated_at();

alter table public.films enable row level security;

revoke all on public.films from anon;
grant select, insert, update, delete on public.films to authenticated;

create policy "Manage own films" on public.films
for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
