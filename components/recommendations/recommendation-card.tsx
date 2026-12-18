import Link from "next/link";
import Image from "next/image";
import { Sparkles, Film, Star } from "lucide-react";
import { posterUrl, releaseYear } from "@/lib/tmdb/images";
import { WatchlistButton } from "@/components/movie/watchlist-button";
import type { TMDBMovieSummary } from "@/types/tmdb";

export function RecommendationCard({
  movie,
  explanation,
  isAuthenticated,
  inWatchlist,
}: {
  movie: TMDBMovieSummary;
  explanation: string;
  isAuthenticated: boolean;
  inWatchlist: boolean;
}) {
  const poster = posterUrl(movie.poster_path, "w342");
  return (
    <div className="flex gap-4 rounded-xl border border-surface-border bg-surface-card/60 p-3">
      <Link href={`/movie/${movie.id}`} className="relative h-32 w-20 shrink-0 overflow-hidden rounded-lg bg-background sm:h-40 sm:w-28">
        {poster ? (
          <Image src={poster} alt={movie.title} fill className="object-cover" sizes="120px" />
        ) : (
          <Film className="m-auto h-6 w-6 text-muted" />
        )}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <div>
            <Link href={`/movie/${movie.id}`} className="line-clamp-1 font-semibold text-white hover:text-accent-bright">
              {movie.title}
            </Link>
            <p className="mt-0.5 flex items-center gap-2 text-xs text-muted">
              <span>{releaseYear(movie.release_date)}</span>
              {movie.vote_average > 0 && (
                <span className="flex items-center gap-0.5 text-accent-bright">
                  <Star className="h-3 w-3 fill-current" /> {movie.vote_average.toFixed(1)}
                </span>
              )}
            </p>
          </div>
          <WatchlistButton
            movieId={movie.id}
            movieSummary={{ title: movie.title, poster_path: movie.poster_path, release_date: movie.release_date, vote_average: movie.vote_average, genre_ids: movie.genre_ids }}
            initialInWatchlist={inWatchlist}
            isAuthenticated={isAuthenticated}
            variant="icon"
            className="!bg-surface-border"
          />
        </div>
        {explanation && (
          <p className="mt-2 flex items-start gap-1.5 text-xs text-muted">
            <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-accent-bright" />
            <span>{explanation}</span>
          </p>
        )}
      </div>
    </div>
  );
}
