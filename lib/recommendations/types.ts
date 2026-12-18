import type { TMDBMovieSummary } from "@/types/tmdb";

export type RecommendationMode =
  | "for_you"
  | "similar_taste"
  | "mood"
  | "taste"
  | "hidden_gems"
  | "because_you_watched"
  | "same_director"
  | "same_actor"
  | "similar_themes"
  | "new_releases";

export interface TasteProfile {
  userId: string;
  ratedMovieIds: number[];
  likedMovieIds: number[];
  dislikedMovieIds: number[];
  watchedIds: number[];
  watchlistIds: number[];
  genreWeights: Record<string, number>; // genre name -> weight, can be negative
  topGenreIds: number[];
  favoriteLanguage: string | null;
  averageLikedRuntime: number | null;
  favoriteActorIds: { id: number; name: string; count: number }[];
  favoriteDirectorIds: { id: number; name: string; count: number }[];
  ratingCount: number;
  genrePercentages: { genre: string; percent: number }[];
}

export interface RecommendedMovie {
  movie: TMDBMovieSummary;
  explanation: string;
  score: number;
}

export const MOOD_CONFIG: Record<
  string,
  { genres: string[]; keywords?: string[]; minRating?: number; maxRuntime?: number; sortBy?: string }
> = {
  happy: { genres: ["Comedy", "Family", "Animation"], minRating: 6 },
  sad: { genres: ["Drama", "Romance"], minRating: 6.5 },
  excited: { genres: ["Action", "Adventure", "Thriller"], minRating: 6 },
  relaxed: { genres: ["Comedy", "Family", "Fantasy"], maxRuntime: 110 },
  thoughtful: { genres: ["Drama", "Science Fiction", "Mystery"], minRating: 7 },
  scary: { genres: ["Horror", "Thriller"], minRating: 5.5 },
  romantic: { genres: ["Romance", "Comedy"], minRating: 6 },
  "mind-bending": { genres: ["Science Fiction", "Mystery", "Thriller"], minRating: 7 },
};
