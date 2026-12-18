-- Make new-account setup work for Google and phone-number sign-ups.
--
-- 0001 built the username from the email address, which broke two ways:
--   * phone sign-ups have no email, so the username came out NULL and the
--     whole sign-up failed;
--   * capital letters were stripped before lowercasing ("John.Doe" -> "ohnoe").
-- Users can change the generated username during onboarding.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  base_username text;
  final_username text;
  suffix int := 0;
begin
  base_username := regexp_replace(
    lower(coalesce(meta->>'username', split_part(new.email, '@', 1), '')),
    '[^a-z0-9_]', '', 'g'
  );
  base_username := left(base_username, 24);
  -- Phone sign-ups (and very short names) get a neutral name; never the
  -- phone number, since usernames are public.
  if length(base_username) < 3 then base_username := 'cinephile'; end if;

  final_username := base_username;
  while exists (select 1 from public.profiles where username = final_username) loop
    suffix := suffix + 1;
    final_username := base_username || suffix::text;
  end loop;

  insert into public.profiles (id, username, full_name, avatar_url)
  values (
    new.id,
    final_username,
    -- Google sends "full_name" or "name", and "avatar_url" or "picture".
    left(coalesce(meta->>'full_name', meta->>'name', ''), 80),
    coalesce(meta->>'avatar_url', meta->>'picture')
  )
  on conflict (id) do nothing;

  insert into public.watchlists (user_id, name) values (new.id, 'My Watchlist')
  on conflict do nothing;

  insert into public.user_preferences (user_id) values (new.id)
  on conflict do nothing;

  return new;
end;
$$;
