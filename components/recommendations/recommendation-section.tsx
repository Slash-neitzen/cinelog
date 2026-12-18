"use client";

import { useEffect, useState } from "react";
import { Loader2, Popcorn } from "lucide-react";
import { RecommendationCard } from "./recommendation-card";
import { EmptyState } from "@/components/ui/empty-state";
import type { TMDBMovieSummary } from "@/types/tmdb";
import type { RecommendationMode } from "@/lib/recommendations/types";

interface Result {
  movie: TMDBMovieSummary;
  explanation: string;
}

export function RecommendationSection({ mode, isAuthenticated }: { mode: RecommendationMode; isAuthenticated: boolean }) {
  const [results, setResults] = useState<Result[] | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    setLoading(true);
    fetch(`/api/recommendations?mode=${mode}`)
      .then((r) => r.json())
      .then((data) => {
        setResults(data.movies ?? []);
        setNote(data.note ?? null);
      })
      .finally(() => setLoading(false));
  }, [mode, isAuthenticated]);

  if (!isAuthenticated) {
    return <EmptyState icon={Popcorn} title="Log in to see personalized recommendations" description="Sign in to unlock this recommendation mode." />;
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-white/40" />
      </div>
    );
  }

  return (
    <div>
      {note && <p className="mb-4 rounded-md border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 text-sm text-white/70">{note}</p>}
      {!results || results.length === 0 ? (
        <EmptyState icon={Popcorn} title="No recommendations yet" description="Rate a few movies to help CineLog learn your taste." />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {results.map((r) => (
            <RecommendationCard key={r.movie.id} movie={r.movie} explanation={r.explanation} isAuthenticated={isAuthenticated} inWatchlist={false} />
          ))}
        </div>
      )}
    </div>
  );
}
