-- DeenFlow initial schema following Supabase Postgres best practices:
-- - bigint identity PKs, text + check constraints, timestamptz
-- - composite & partial indexes aligned with access patterns
-- - RLS enabled on every table using cached (select auth.uid())

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  city text,
  timezone text not null default 'UTC',
  prayer_method text not null default 'MWL',
  daily_quran_pages_goal smallint not null default 4 check (daily_quran_pages_goal > 0),
  ramadan_mode_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.daily_goals (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_date date not null default current_date,
  title text not null,
  time_label text,
  category text not null check (category in ('prayer', 'quran', 'study', 'work', 'adhkar')),
  is_done boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.schedule_blocks (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  block_date date not null,
  start_time time not null,
  title text not null,
  subtitle text,
  category text not null check (category in ('prayer', 'study', 'work')),
  source text not null default 'manual' check (source in ('manual', 'ai', 'reflection', 'prayer_api')),
  created_at timestamptz not null default now()
);

create table if not exists public.quran_reflections (
  id bigint generated always as identity primary key,
  topic text not null check (topic in ('Discipline', 'Patience', 'Gratitude', 'Time')),
  surah_reference text not null,
  meaning text not null,
  disclaimer text not null default 'Paraphrased meaning · check a trusted translation and tafsir',
  reflection_body text not null,
  suggested_goal text not null,
  suggested_time time,
  created_at timestamptz not null default now()
);

create table if not exists public.ramadan_logs (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  ramadan_day smallint not null check (ramadan_day between 1 and 30),
  log_date date not null,
  juz_completed smallint not null default 0 check (juz_completed between 0 and 30),
  pages_read smallint not null default 0 check (pages_read >= 0),
  daily_page_goal smallint not null default 20 check (daily_page_goal > 0),
  taraweeh_done boolean not null default false,
  sadaqah_done boolean not null default false,
  dua_before_iftar_done boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (user_id, log_date)
);

create table if not exists public.ai_messages (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  plan_json jsonb,
  added_to_schedule boolean not null default false,
  created_at timestamptz not null default now()
);

-- Composite & partial indexes (equality columns first, range/order last)
create index if not exists daily_goals_user_date_idx
  on public.daily_goals (user_id, goal_date, is_done);

create index if not exists daily_goals_pending_idx
  on public.daily_goals (user_id, goal_date)
  where is_done = false;

create index if not exists schedule_blocks_user_date_time_idx
  on public.schedule_blocks (user_id, block_date, start_time);

create index if not exists ai_messages_user_created_idx
  on public.ai_messages (user_id, created_at desc);

create index if not exists quran_reflections_topic_idx
  on public.quran_reflections (topic);

-- Enable Row-Level Security on every table
alter table public.profiles enable row level security;
alter table public.daily_goals enable row level security;
alter table public.schedule_blocks enable row level security;
alter table public.quran_reflections enable row level security;
alter table public.ramadan_logs enable row level security;
alter table public.ai_messages enable row level security;

-- Optimized RLS policies using cached (select auth.uid())
create policy profiles_owner_all on public.profiles
  for all to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy daily_goals_owner_all on public.daily_goals
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy schedule_blocks_owner_all on public.schedule_blocks
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy ramadan_logs_owner_all on public.ramadan_logs
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy ai_messages_owner_all on public.ai_messages
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy quran_reflections_public_read on public.quran_reflections
  for select to anon, authenticated
  using (true);

-- Seed initial curated Qur'an & reflections rows
insert into public.quran_reflections (topic, surah_reference, meaning, reflection_body, suggested_goal, suggested_time)
values
  (
    'Discipline',
    'SURAH AL-INSHIRAH · 94:7–8',
    'So when you have finished your duties, stand up for worship, and to your Lord direct your longing.',
    'True discipline is purposeful transition. Finish one responsibility with ihsan, then move intentionally to the next without drifting.',
    'Close all extra tabs and work on one priority task for 45 minutes right after Dhuhr.',
    '13:00'
  ),
  (
    'Patience',
    'SURAH AL-BAQARAH · 2:153',
    'Seek help through patience and prayer. Allah is with those who are patient.',
    'When your day feels heavy, don''t rush past the pause. Pray, breathe, then take the next small step.',
    'Take 2 quiet minutes before each study block to pause and make dua.',
    '16:25'
  ),
  (
    'Gratitude',
    'SURAH IBRAHIM · 14:7',
    'If you are grateful, I will surely increase you; gratitude anchors the heart in abundance.',
    'Noticing barakah in small wins shifts productivity from anxious striving to steady, peaceful effort.',
    'Write down 3 blessings and 1 completed effort after Maghrib prayer.',
    '19:00'
  ),
  (
    'Time',
    'SURAH AL-ASR · 103:1–3',
    'By time, humanity is in loss — except those who have faith, do righteous deeds, and advise one another to truth and patience.',
    'Time is your most finite trust. Anchor your hours around the five prayers so the important never gets crowded out by the urgent.',
    'Protect 15 distraction-free minutes before Fajr or Maghrib to plan tomorrow.',
    '18:15'
  )
on conflict do nothing;
