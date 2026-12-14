-- Admin helpers to run in the Supabase SQL Editor (no keys needed on your computer).
--
--   select wordup_admin.create_user('dana', 'dana1234', 'דנה');   -- create, or change password/name
--   select wordup_admin.delete_user('dana');                       -- delete user + all their data
--   select * from wordup_admin.users;                              -- list users
--   select * from wordup_admin.ratings;                            -- association ratings, worst first
--
-- Only a username and password are stored. Supabase Auth needs an internal
-- login id, so the user is stored as <username>@wordup.local (not a real
-- address; nothing is ever sent to it). The app logs in the same way.
--
-- Everything lives in the "wordup_admin" schema, which the website's API
-- cannot reach: only you (in the SQL Editor) can call these.

create extension if not exists pgcrypto with schema extensions;
-- In case an older 0001 (before usernames) was applied:
alter table public.profiles add column if not exists username text unique;
create schema if not exists wordup_admin;
revoke all on schema wordup_admin from public, anon, authenticated;

create or replace function wordup_admin.create_user(p_username text, p_password text, p_display_name text default '')
returns text
language plpgsql
security definer
set search_path = public, extensions, auth
as $$
declare
  v_username text := lower(trim(p_username));
  v_email text := v_username || '@wordup.local';
  v_name text := coalesce(nullif(trim(p_display_name), ''), v_username);
  v_id uuid;
begin
  if v_username !~ '^[a-z0-9._-]{2,32}$' then
    raise exception 'Username: 2-32 characters, English letters, digits, . _ - only';
  end if;
  if length(p_password) < 6 then
    raise exception 'Password must be at least 6 characters';
  end if;

  select id into v_id from auth.users where email = v_email;

  if v_id is not null then
    update auth.users
       set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')),
           raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb)
                                || jsonb_build_object('username', v_username, 'display_name', v_name),
           updated_at = now()
     where id = v_id;
    update public.profiles set display_name = v_name, username = v_username where id = v_id;
    return 'Updated ' || v_username || ' (new password)';
  end if;

  v_id := gen_random_uuid();
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new
  ) values (
    '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
    extensions.crypt(p_password, extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('username', v_username, 'display_name', v_name),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
  values (
    gen_random_uuid(), v_id, v_id::text, 'email',
    jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true),
    now(), now(), now()
  );
  -- public.profiles row is created by the on_auth_user_created trigger (0001).
  return 'Created ' || v_username;
end $$;

create or replace function wordup_admin.delete_user(p_username text)
returns text
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_email text := lower(trim(p_username)) || '@wordup.local';
  v_id uuid;
begin
  select id into v_id from auth.users where email = v_email;
  if v_id is null then
    raise exception 'No user named %', p_username;
  end if;
  delete from auth.users where id = v_id;  -- cascades to profile, progress, activity, ratings
  return 'Deleted ' || lower(trim(p_username));
end $$;

create or replace view wordup_admin.users as
select split_part(u.email, '@', 1) as username,
       coalesce(p.display_name, '') as display_name,
       u.created_at::date as created,
       u.last_sign_in_at as last_login,
       p.exam_date
  from auth.users u
  left join public.profiles p on p.id = u.id
 where u.email like '%@wordup.local'
 order by u.created_at;

-- Average rating per word, counting only ratings of the latest version of each association.
create or replace view wordup_admin.ratings as
with latest as (
  select distinct on (word_id) word_id, mnemonic
    from public.mnemonic_votes
   order by word_id, updated_at desc
)
select v.word,
       round(avg(v.vote), 2) as average,
       count(*) as ratings,
       l.mnemonic as association
  from public.mnemonic_votes v
  join latest l on l.word_id = v.word_id and l.mnemonic = v.mnemonic
 group by v.word, l.mnemonic
 order by average, ratings desc;

revoke all on all functions in schema wordup_admin from public, anon, authenticated;
revoke all on all tables in schema wordup_admin from public, anon, authenticated;
