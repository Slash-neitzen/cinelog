"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { MovieGrid } from "./movie-grid";
import type { TMDBMovieSummary } from "@/types/tmdb";

export function DiscoverResults({
  initialResults,
  initialTotalPages,
  isAuthenticated,
  watchlistIds,
}: {
  initialResults: TMDBMovieSummary[];
  initialTotalPages: number;
  isAuthenticated: boolean;
  watchlistIds: number[];
}) {
  const [movies, setMovies] = useState(initialResults);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const searchParams = useSearchParams();
  const watchlistSet = new Set(watchlistIds);

  async function loadMore() {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams(searchParams.toString());
      params.set("page", String(page + 1));
      const res = await fetch(`/api/discover?${params.toString()}`);
      if (!res.ok) throw new Error(res.status === 429 ? "Slow down a little, then try again." : "Couldn't load more movies.");
      const data: { results?: TMDBMovieSummary[] } = await res.json();
      // TMDB's popularity order shifts between requests, so the next page can
      // repeat a movie already shown; skip those.
      setMovies((prev) => {
        const seen = new Set(prev.map((m) => m.id));
        return [...prev, ...(data.results ?? []).filter((m) => !seen.has(m.id))];
      });
      setPage((p) => p + 1);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <MovieGrid movies={movies} isAuthenticated={isAuthenticated} watchlistIds={watchlistSet} emptyMessage="No movies match these filters" />
      {error && <p className="mt-6 text-center text-sm text-red-400">{error}</p>}
      {page < initialTotalPages && (
        <div className="mt-8 flex justify-center">
          <button
            onClick={loadMore}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-surface-border px-6 py-2.5 text-sm font-semibold text-white hover:bg-surface-card disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {error ? "Try again" : "Load more"}
          </button>
        </div>
      )}
    </div>
  );
}
