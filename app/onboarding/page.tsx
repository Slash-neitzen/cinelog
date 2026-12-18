"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Check, Loader2 } from "lucide-react";
import { posterUrl } from "@/lib/tmdb/images";
import { cn } from "@/lib/utils/cn";
import { useToast } from "@/components/ui/toast";
import type { TMDBGenre, TMDBMovieSummary } from "@/types/tmdb";

export default function OnboardingPage() {
  const [genres, setGenres] = useState<TMDBGenre[]>([]);
  const [selectedGenres, setSelectedGenres] = useState<number[]>([]);
  const [query, setQuery] = useState("");
  const [movieResults, setMovieResults] = useState<TMDBMovieSummary[]>([]);
  const [selectedMovies, setSelectedMovies] = useState<TMDBMovieSummary[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    fetch("/api/genres")
      .then((r) => r.json())
      .then((d) => setGenres(d.genres ?? []));
  }, []);

  useEffect(() => {
    if (query.trim().length < 2) {
      setMovieResults([]);
      return;
    }
    const t = setTimeout(() => {
      fetch(`/api/movies/search?q=${encodeURIComponent(query)}`)
        .then((r) => r.json())
        .then((d) => setMovieResults(d.results ?? []));
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  function toggleGenre(id: number) {
    setSelectedGenres((prev) => (prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]));
  }

  function toggleMovie(movie: TMDBMovieSummary) {
    setSelectedMovies((prev) =>
      prev.some((m) => m.id === movie.id) ? prev.filter((m) => m.id !== movie.id) : prev.length < 6 ? [...prev, movie] : prev
    );
  }

  async function finish() {
    setSubmitting(true);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ genreIds: selectedGenres, favoriteMovieIds: selectedMovies.map((m) => m.id) }),
      });
      if (!res.ok) throw new Error();
      router.push("/");
      router.refresh();
    } catch {
      toast("Couldn't save your preferences. Please try again.", "error");
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold text-white">Tell us what you love</h1>
      <p className="mt-1 text-sm text-muted">This powers your personalized recommendations from day one.</p>

      <section className="mt-8">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Pick your favorite genres</h2>
        <div className="flex flex-wrap gap-2">
          {genres.map((g) => (
            <button
              key={g.id}
              onClick={() => toggleGenre(g.id)}
              className={cn(
                "rounded-full border px-4 py-2 text-sm font-medium transition",
                selectedGenres.includes(g.id)
                  ? "border-accent bg-accent-muted text-accent-bright"
                  : "border-surface-border text-muted hover:text-white"
              )}
            >
              {g.name}
            </button>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Favorite movies <span className="normal-case text-muted">(optional, up to 6)</span>
        </h2>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search for a movie..."
          className="w-full rounded-lg border border-surface-border bg-surface-card px-3 py-2.5 text-sm text-white outline-none placeholder:text-muted-foreground focus:border-accent"
        />
        {movieResults.length > 0 && (
          <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4">
            {movieResults.slice(0, 8).map((m) => {
              const selected = selectedMovies.some((sm) => sm.id === m.id);
              return (
                <button key={m.id} onClick={() => toggleMovie(m)} className="relative overflow-hidden rounded-lg text-left">
                  <div className="relative aspect-[2/3] w-full bg-surface-card">
                    {posterUrl(m.poster_path) && (
                      <Image src={posterUrl(m.poster_path)!} alt={m.title} fill className="object-cover" />
                    )}
                    {selected && (
                      <div className="absolute inset-0 flex items-center justify-center bg-accent/40">
                        <Check className="h-8 w-8 text-white" />
                      </div>
                    )}
                  </div>
                  <p className="mt-1 line-clamp-1 text-xs text-white">{m.title}</p>
                </button>
              );
            })}
          </div>
        )}
        {selectedMovies.length > 0 && <p className="mt-2 text-xs text-muted">{selectedMovies.length}/6 selected</p>}
      </section>

      <button
        onClick={finish}
        disabled={submitting || selectedGenres.length === 0}
        className="mt-10 flex w-full items-center justify-center gap-2 rounded-lg bg-accent py-3 text-sm font-semibold text-black transition hover:bg-accent-bright disabled:opacity-50"
      >
        {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
        Start exploring CineLog
      </button>
    </div>
  );
}
