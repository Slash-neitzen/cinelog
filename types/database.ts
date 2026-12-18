// Hand-written types mirroring supabase/migrations/0001_init.sql.
// Kept in sync manually; regenerate with `supabase gen types typescript` once
// the project is linked to a live Supabase instance for full type safety.

export interface Profile {
  id: string;
  username: string;
  full_name: string;
  bio: string;
  avatar_url: string | null;
  is_dev_account: boolean;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface MovieCache {
  tmdb_id: number;
  title: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string | null;
  runtime: number | null;
  overview: string | null;
  genres: { id: number; name: string }[];
  vote_average: number | null;
  original_language: string | null;
  cached_at: string;
}

export interface Rating {
  id: string;
  user_id: string;
  movie_id: number;
  rating: number;
  created_at: string;
  updated_at: string;
}

export interface WatchHistoryEntry {
  id: string;
  user_id: string;
  movie_id: number;
  watched_date: string;
  is_rewatch: boolean;
  rating: number | null;
  review_text: string | null;
  created_at: string;
}

export interface Review {
  id: string;
  user_id: string;
  movie_id: number;
  rating: number | null;
  body: string;
  is_flagged: boolean;
  created_at: string;
  updated_at: string;
}

export interface Like {
  id: string;
  user_id: string;
  review_id: string;
  created_at: string;
}

export interface Comment {
  id: string;
  review_id: string;
  user_id: string;
  body: string;
  is_flagged: boolean;
  created_at: string;
}

export interface Watchlist {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
}

export interface WatchlistItem {
  id: string;
  watchlist_id: string;
  movie_id: number;
  added_at: string;
  watched: boolean;
}

export interface Follow {
  follower_id: string;
  following_id: string;
  created_at: string;
}

export interface MovieList {
  id: string;
  user_id: string;
  name: string;
  description: string;
  cover_image_url: string | null;
  visibility: "public" | "private";
  created_at: string;
  updated_at: string;
}

export interface ListItem {
  id: string;
  list_id: string;
  movie_id: number;
  position: number;
  note: string | null;
  added_at: string;
}

export interface FavoriteMovie {
  id: string;
  user_id: string;
  movie_id: number;
  position: number;
  created_at: string;
}

export interface FavoriteGenre {
  id: string;
  user_id: string;
  genre_id: number;
  genre_name: string;
  created_at: string;
}

export interface UserPreferences {
  user_id: string;
  preferred_languages: string[];
  preferred_runtime_min: number | null;
  preferred_runtime_max: number | null;
  last_mood: string | null;
  mood_history: { mood: string; at: string }[];
  updated_at: string;
}

export type RecommendationSource =
  | "for_you"
  | "similar_taste"
  | "mood"
  | "taste"
  | "hidden_gems"
  | "because_you_watched"
  | "same_director"
  | "same_actor"
  | "similar_themes"
  | "new_releases"
  | "ai_chat"
  | "similar_movies";

export interface RecommendationEvent {
  id: string;
  user_id: string;
  movie_id: number;
  source: RecommendationSource;
  action: "shown" | "clicked" | "added_watchlist" | "dismissed" | "rated";
  created_at: string;
}
