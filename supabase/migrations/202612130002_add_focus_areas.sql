alter table public.profiles
  add column if not exists focus_areas text[] not null default '{}';
