create table if not exists public.google_calendar_connections (
  user_id uuid primary key references auth.users(id) on delete cascade,
  google_email text not null,
  encrypted_refresh_token text not null,
  updated_at timestamptz not null default now()
);

alter table public.google_calendar_connections enable row level security;

grant select, insert, update, delete
  on table public.google_calendar_connections
  to authenticated;

create policy google_calendar_connections_owner_all
  on public.google_calendar_connections
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
