-- ============================================================================
-- CineLog database schema
-- Target: Supabase (PostgreSQL 15+). Run in order against a fresh project
-- (or `supabase db push` / paste into the SQL editor).
-- ============================================================================

create extension if not exists "uuid-ossp";
create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- profiles: 1:1 extension of auth.users
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  full_name text not null default '',
  bio text not null default '',
  avatar_url text,
  is_dev_account boolean not null default false,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_profiles_username on public.profiles (lower(username));

-- ----------------------------------------------------------------------------
-- movies: lightweight local cache of TMDB metadata, upserted whenever a user
-- interacts with a movie (rate/review/watchlist/list). This lets FKs work
-- locally without mirroring the entire TMDB catalog. It is NOT the source of
-- truth for movie data -- the app always renders live TMDB fields when
-- available and refreshes this cache opportunistically.
-- ----------------------------------------------------------------------------
create table if not exists public.movies (
  tmdb_id integer primary key,
  title text not null,
  poster_path text,
  backdrop_path text,
  release_date date,
  runtime integer,
  overview text,
  genres jsonb not null default '[]'::jsonb,
  vote_average numeric(3,1),
  original_language text,
  cached_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- ratings: one current rating per (user, movie). 0.5-5.0 in 0.5 steps.
-- ----------------------------------------------------------------------------
create table if not exists public.ratings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  movie_id integer not null references public.movies(tmdb_id) on delete cascade,
  rating numeric(2,1) not null check (rating >= 0.5 and rating <= 5 and mod((rating * 10)::int, 5) = 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, movie_id)
);
create index if not exists idx_ratings_user on public.ratings (user_id);
create index if not exists idx_ratings_movie on public.ratings (movie_id);

-- ----------------------------------------------------------------------------
-- watch_history: every logged watch (supports multiple rewatches per movie)
-- ----------------------------------------------------------------------------
create table if not exists public.watch_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  movie_id integer not null references public.movies(tmdb_id) on delete cascade,
  watched_date date not null default current_date,
  is_rewatch boolean not null default false,
  rating numeric(2,1) check (rating is null or (rating >= 0.5 and rating <= 5)),
  review_text text,
  created_at timestamptz not null default now()
);
create index if not exists idx_watch_history_user on public.watch_history (user_id, watched_date desc);
create index if not exists idx_watch_history_movie on public.watch_history (movie_id);

-- ----------------------------------------------------------------------------
-- reviews: a user's public review for a movie (one canonical review/movie/user)
-- ----------------------------------------------------------------------------
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  movie_id integer not null references public.movies(tmdb_id) on delete cascade,
  rating numeric(2,1) check (rating is null or (rating >= 0.5 and rating <= 5)),
  body text not null check (char_length(body) between 1 and 8000),
  is_flagged boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, movie_id)
);
create index if not exists idx_reviews_movie on public.reviews (movie_id, created_at desc);
create index if not exists idx_reviews_user on public.reviews (user_id, created_at desc);

create table if not exists public.likes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  review_id uuid not null references public.reviews(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, review_id)
);
create index if not exists idx_likes_review on public.likes (review_id);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.reviews(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  is_flagged boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists idx_comments_review on public.comments (review_id, created_at);

-- ----------------------------------------------------------------------------
-- watchlists / watchlist_items
-- ----------------------------------------------------------------------------
create table if not exists public.watchlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null default 'My Watchlist',
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create table if not exists public.watchlist_items (
  id uuid primary key default gen_random_uuid(),
  watchlist_id uuid not null references public.watchlists(id) on delete cascade,
  movie_id integer not null references public.movies(tmdb_id) on delete cascade,
  added_at timestamptz not null default now(),
  watched boolean not null default false,
  unique (watchlist_id, movie_id)
);
create index if not exists idx_watchlist_items_watchlist on public.watchlist_items (watchlist_id);

-- ----------------------------------------------------------------------------
-- follows (social graph)
-- ----------------------------------------------------------------------------
create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);
create index if not exists idx_follows_following on public.follows (following_id);

-- ----------------------------------------------------------------------------
-- lists (custom movie lists)
-- ----------------------------------------------------------------------------
create table if not exists public.lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  description text not null default '',
  cover_image_url text,
  visibility text not null default 'public' check (visibility in ('public', 'private')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_lists_user on public.lists (user_id);

create table if not exists public.list_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.lists(id) on delete cascade,
  movie_id integer not null references public.movies(tmdb_id) on delete cascade,
  position integer not null default 0,
  note text,
  added_at timestamptz not null default now(),
  unique (list_id, movie_id)
);
create index if not exists idx_list_items_list on public.list_items (list_id, position);

-- ----------------------------------------------------------------------------
-- favorites / preferences (onboarding + ongoing signals)
-- ----------------------------------------------------------------------------
create table if not exists public.favorite_movies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  movie_id integer not null references public.movies(tmdb_id) on delete cascade,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, movie_id)
);

create table if not exists public.favorite_genres (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  genre_id integer not null,
  genre_name text not null,
  created_at timestamptz not null default now(),
  unique (user_id, genre_id)
);

create table if not exists public.user_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  preferred_languages text[] not null default '{}',
  preferred_runtime_min integer,
  preferred_runtime_max integer,
  last_mood text,
  mood_history jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- recommendation_events: feedback loop for the recommendation engine
-- ----------------------------------------------------------------------------
create table if not exists public.recommendation_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  movie_id integer not null references public.movies(tmdb_id) on delete cascade,
  source text not null check (source in (
    'for_you','similar_taste','mood','taste','hidden_gems','because_you_watched',
    'same_director','same_actor','similar_themes','new_releases','ai_chat','similar_movies'
  )),
  action text not null check (action in ('shown','clicked','added_watchlist','dismissed','rated')),
  created_at timestamptz not null default now()
);
create index if not exists idx_recevents_user on public.recommendation_events (user_id, created_at desc);

-- ============================================================================
-- Row Level Security
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.movies enable row level security;
alter table public.ratings enable row level security;
alter table public.watch_history enable row level security;
alter table public.reviews enable row level security;
alter table public.likes enable row level security;
alter table public.comments enable row level security;
alter table public.watchlists enable row level security;
alter table public.watchlist_items enable row level security;
alter table public.follows enable row level security;
alter table public.lists enable row level security;
alter table public.list_items enable row level security;
alter table public.favorite_movies enable row level security;
alter table public.favorite_genres enable row level security;
alter table public.user_preferences enable row level security;
alter table public.recommendation_events enable row level security;

-- profiles: publicly readable, self-writable
create policy "profiles_select_all" on public.profiles for select using (true);
create policy "profiles_insert_self" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles_update_self" on public.profiles for update using (auth.uid() = id);

-- movies cache: publicly readable; any authenticated user may upsert cache rows
create policy "movies_select_all" on public.movies for select using (true);
create policy "movies_insert_auth" on public.movies for insert to authenticated with check (true);
create policy "movies_update_auth" on public.movies for update to authenticated using (true);

-- ratings: public read (needed for taste stats on public profiles), owner write
create policy "ratings_select_all" on public.ratings for select using (true);
create policy "ratings_insert_self" on public.ratings for insert with check (auth.uid() = user_id);
create policy "ratings_update_self" on public.ratings for update using (auth.uid() = user_id);
create policy "ratings_delete_self" on public.ratings for delete using (auth.uid() = user_id);

-- watch_history: public read, owner write
create policy "watch_history_select_all" on public.watch_history for select using (true);
create policy "watch_history_insert_self" on public.watch_history for insert with check (auth.uid() = user_id);
create policy "watch_history_update_self" on public.watch_history for update using (auth.uid() = user_id);
create policy "watch_history_delete_self" on public.watch_history for delete using (auth.uid() = user_id);

-- reviews: public read, owner write
create policy "reviews_select_all" on public.reviews for select using (true);
create policy "reviews_insert_self" on public.reviews for insert with check (auth.uid() = user_id);
create policy "reviews_update_self" on public.reviews for update using (auth.uid() = user_id);
create policy "reviews_delete_self" on public.reviews for delete using (auth.uid() = user_id);

-- likes: public read, owner write
create policy "likes_select_all" on public.likes for select using (true);
create policy "likes_insert_self" on public.likes for insert with check (auth.uid() = user_id);
create policy "likes_delete_self" on public.likes for delete using (auth.uid() = user_id);

-- comments: public read, owner write
create policy "comments_select_all" on public.comments for select using (true);
create policy "comments_insert_self" on public.comments for insert with check (auth.uid() = user_id);
create policy "comments_update_self" on public.comments for update using (auth.uid() = user_id);
create policy "comments_delete_self" on public.comments for delete using (auth.uid() = user_id);

-- watchlists / items: owner-only
create policy "watchlists_select_self" on public.watchlists for select using (auth.uid() = user_id);
create policy "watchlists_insert_self" on public.watchlists for insert with check (auth.uid() = user_id);
create policy "watchlists_delete_self" on public.watchlists for delete using (auth.uid() = user_id);

create policy "watchlist_items_select_self" on public.watchlist_items for select using (
  exists (select 1 from public.watchlists w where w.id = watchlist_id and w.user_id = auth.uid())
);
create policy "watchlist_items_insert_self" on public.watchlist_items for insert with check (
  exists (select 1 from public.watchlists w where w.id = watchlist_id and w.user_id = auth.uid())
);
create policy "watchlist_items_update_self" on public.watchlist_items for update using (
  exists (select 1 from public.watchlists w where w.id = watchlist_id and w.user_id = auth.uid())
);
create policy "watchlist_items_delete_self" on public.watchlist_items for delete using (
  exists (select 1 from public.watchlists w where w.id = watchlist_id and w.user_id = auth.uid())
);

-- follows: public read, self-managed
create policy "follows_select_all" on public.follows for select using (true);
create policy "follows_insert_self" on public.follows for insert with check (auth.uid() = follower_id);
create policy "follows_delete_self" on public.follows for delete using (auth.uid() = follower_id);

-- lists: public lists readable by all, private only by owner; owner write
create policy "lists_select_visible" on public.lists for select using (
  visibility = 'public' or user_id = auth.uid()
);
create policy "lists_insert_self" on public.lists for insert with check (auth.uid() = user_id);
create policy "lists_update_self" on public.lists for update using (auth.uid() = user_id);
create policy "lists_delete_self" on public.lists for delete using (auth.uid() = user_id);

create policy "list_items_select_visible" on public.list_items for select using (
  exists (select 1 from public.lists l where l.id = list_id and (l.visibility = 'public' or l.user_id = auth.uid()))
);
create policy "list_items_insert_self" on public.list_items for insert with check (
  exists (select 1 from public.lists l where l.id = list_id and l.user_id = auth.uid())
);
create policy "list_items_update_self" on public.list_items for update using (
  exists (select 1 from public.lists l where l.id = list_id and l.user_id = auth.uid())
);
create policy "list_items_delete_self" on public.list_items for delete using (
  exists (select 1 from public.lists l where l.id = list_id and l.user_id = auth.uid())
);

-- favorites/preferences: owner-only
create policy "favorite_movies_select_all" on public.favorite_movies for select using (true);
create policy "favorite_movies_insert_self" on public.favorite_movies for insert with check (auth.uid() = user_id);
create policy "favorite_movies_delete_self" on public.favorite_movies for delete using (auth.uid() = user_id);

create policy "favorite_genres_select_all" on public.favorite_genres for select using (true);
create policy "favorite_genres_insert_self" on public.favorite_genres for insert with check (auth.uid() = user_id);
create policy "favorite_genres_delete_self" on public.favorite_genres for delete using (auth.uid() = user_id);

create policy "user_preferences_select_self" on public.user_preferences for select using (auth.uid() = user_id);
create policy "user_preferences_upsert_self" on public.user_preferences for insert with check (auth.uid() = user_id);
create policy "user_preferences_update_self" on public.user_preferences for update using (auth.uid() = user_id);

-- recommendation_events: owner-only
create policy "rec_events_select_self" on public.recommendation_events for select using (auth.uid() = user_id);
create policy "rec_events_insert_self" on public.recommendation_events for insert with check (auth.uid() = user_id);

-- ============================================================================
-- Trigger: auto-create profile + default watchlist on signup
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  base_username text;
  final_username text;
  suffix int := 0;
begin
  base_username := lower(regexp_replace(coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)), '[^a-z0-9_]', '', 'g'));
  if base_username = '' then base_username := 'user'; end if;
  final_username := base_username;
  while exists (select 1 from public.profiles where username = final_username) loop
    suffix := suffix + 1;
    final_username := base_username || suffix::text;
  end loop;

  insert into public.profiles (id, username, full_name, avatar_url)
  values (
    new.id,
    final_username,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;

  insert into public.watchlists (user_id, name) values (new.id, 'My Watchlist')
  on conflict do nothing;

  insert into public.user_preferences (user_id) values (new.id)
  on conflict do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- updated_at bump helper
create or replace function public.bump_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.bump_updated_at();

drop trigger if exists trg_ratings_updated on public.ratings;
create trigger trg_ratings_updated before update on public.ratings
  for each row execute function public.bump_updated_at();

drop trigger if exists trg_reviews_updated on public.reviews;
create trigger trg_reviews_updated before update on public.reviews
  for each row execute function public.bump_updated_at();

drop trigger if exists trg_lists_updated on public.lists;
create trigger trg_lists_updated before update on public.lists
  for each row execute function public.bump_updated_at();
