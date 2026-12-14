-- 1-5 star ratings of built-in mnemonics, so the admin can find and fix weak ones.
-- See the results in the SQL Editor: select * from wordup_admin.ratings;  (after 0003)
create table if not exists public.mnemonic_votes (
  user_id uuid not null references auth.users (id) on delete cascade,
  word_id int not null,
  word text not null default '',
  vote smallint not null check (vote between 1 and 5),
  mnemonic text not null default '',
  updated_at timestamptz not null default now(),
  primary key (user_id, word_id)
);

drop trigger if exists mnemonic_votes_touch on public.mnemonic_votes;
create trigger mnemonic_votes_touch before update on public.mnemonic_votes for each row execute function public.touch_updated_at();

alter table public.mnemonic_votes enable row level security;
create policy "own votes" on public.mnemonic_votes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
