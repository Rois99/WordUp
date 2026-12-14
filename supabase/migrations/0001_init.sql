-- WordUp initial schema
-- Apply with: supabase db push  (or paste into the Supabase SQL editor)

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique,
  display_name text not null default '',
  exam_type text not null default 'psychometric' check (exam_type in ('psychometric', 'amirnet', 'other')),
  exam_date date,
  daily_minutes int not null default 20 check (daily_minutes between 5 and 240),
  onboarded boolean not null default false,
  placement_done boolean not null default false,
  level_estimates jsonb not null default '{}'::jsonb,
  sound_on boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.word_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  word_id int not null,
  state text not null check (state in ('new', 'assumed', 'learning', 'review', 'known')),
  ease real not null default 2.5,
  interval_days real not null default 0,
  due_at timestamptz not null default now(),
  reps int not null default 0,
  lapses int not null default 0,
  step int not null default 0,
  last_seen_at timestamptz,
  streak int not null default 0,
  custom_mnemonic text,
  starred boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, word_id)
);
create index if not exists word_progress_due_idx on public.word_progress (user_id, due_at);

create table if not exists public.daily_activity (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  xp int not null default 0,
  reviews int not null default 0,
  new_learned int not null default 0,
  correct int not null default 0,
  answers int not null default 0,
  goal_met boolean not null default false,
  primary key (user_id, day)
);

-- keep updated_at fresh
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
drop trigger if exists word_progress_touch on public.word_progress;
create trigger word_progress_touch before update on public.word_progress for each row execute function public.touch_updated_at();

-- Create a profile row automatically when scripts/create-user.mjs adds a user
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'username', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'display_name', '')
  )
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Row level security: every user sees only their own rows
alter table public.profiles enable row level security;
alter table public.word_progress enable row level security;
alter table public.daily_activity enable row level security;

create policy "own profile" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "own progress" on public.word_progress for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own activity" on public.daily_activity for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
