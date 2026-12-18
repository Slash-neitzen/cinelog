import { MovieCard } from "./movie-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Film } from "lucide-react";
import type { DisplayMovie } from "@/types/ui";

export function MovieGrid({
  movies,
  isAuthenticated = false,
  watchlistIds = new Set<number>(),
  emptyMessage = "No movies found",
}: {
  movies: DisplayMovie[];
  isAuthenticated?: boolean;
  watchlistIds?: Set<number>;
  emptyMessage?: string;
}) {
  if (movies.length === 0) {
    return <EmptyState icon={Film} title={emptyMessage} description="Try adjusting your filters or search terms." />;
  }
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {movies.map((movie) => (
        <MovieCard key={movie.id} movie={movie} isAuthenticated={isAuthenticated} inWatchlist={watchlistIds.has(movie.id)} />
      ))}
    </div>
  );
}
