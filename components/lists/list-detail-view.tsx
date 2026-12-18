"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, Loader2, Search, Trash2, X } from "lucide-react";
import { posterUrl, releaseYear } from "@/lib/tmdb/images";
import { useToast } from "@/components/ui/toast";
import type { TMDBMovieSummary } from "@/types/tmdb";

export interface ListMovie {
  id: number;
  title: string;
  poster_path: string | null;
  release_date: string | null;
}

export function ListDetailView({ listId, initialItems, isOwner }: { listId: string; initialItems: ListMovie[]; isOwner: boolean }) {
  const [items, setItems] = useState(initialItems);
  const [showSearch, setShowSearch] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<TMDBMovieSummary[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const q = query.trim();
    setSearchError(false);
    if (q.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }
    const controller = new AbortController();
    setSearching(true);
    const t = setTimeout(() => {
      fetch(`/api/movies/search?q=${encodeURIComponent(q)}`, { signal: controller.signal })
        .then((r) => {
          if (!r.ok) throw new Error();
          return r.json();
        })
        .then((d) => setResults(d.results ?? []))
        .catch((err) => {
          if (err?.name === "AbortError") return;
          setResults([]);
          setSearchError(true);
        })
        .finally(() => {
          if (!controller.signal.aborted) setSearching(false);
        });
    }, 300);
    return () => {
      clearTimeout(t);
      controller.abort();
    };
  }, [query]);

  async function addMovie(movie: TMDBMovieSummary) {
    if (items.some((i) => i.id === movie.id)) return;
    setItems((prev) => [...prev, movie]);
    try {
      const res = await fetch(`/api/lists/${listId}/items`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ movieId: movie.id }),
      });
      if (!res.ok) throw new Error();
      toast(`Added ${movie.title}`, "success");
    } catch {
      setItems((prev) => prev.filter((i) => i.id !== movie.id));
      toast("Couldn't add movie", "error");
    }
  }

  async function removeMovie(movieId: number) {
    const prev = items;
    setItems((p) => p.filter((i) => i.id !== movieId));
    try {
      const res = await fetch(`/api/lists/${listId}/items`, {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ movieId }),
      });
      if (!res.ok) throw new Error();
    } catch {
      setItems(prev);
      toast("Couldn't remove movie", "error");
    }
  }

  return (
    <div>
      {isOwner && (
        <div className="mb-6">
          {showSearch ? (
            <div className="rounded-xl border border-surface-border bg-surface-card p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    autoFocus
                    type="search"
                    enterKeyHint="search"
                    aria-label="Search movies to add"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search movies to add..."
                    className="w-full rounded-lg border border-surface-border bg-background py-2 pl-9 pr-3 text-sm text-white outline-none focus:border-accent"
                  />
                </div>
                <button onClick={() => setShowSearch(false)} aria-label="Close search" className="ml-3 flex h-9 w-9 items-center justify-center text-muted hover:text-white">
                  <X className="h-5 w-5" />
                </button>
              </div>
              {searching && results.length === 0 && (
                <p className="flex items-center gap-2 text-sm text-muted">
                  <Loader2 className="h-4 w-4 animate-spin" /> Searching…
                </p>
              )}
              {searchError && <p className="text-sm text-red-400">Search isn't working right now. Please try again.</p>}
              {!searching && !searchError && query.trim().length >= 2 && results.length === 0 && (
                <p className="text-sm text-muted">No movies found for "{query.trim()}".</p>
              )}
              {results.length > 0 && (
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
                  {results.slice(0, 12).map((m) => {
                    const added = items.some((i) => i.id === m.id);
                    return (
                      <button
                        key={m.id}
                        onClick={() => addMovie(m)}
                        disabled={added}
                        aria-label={`${added ? "Already in list" : "Add"}: ${m.title}${releaseYear(m.release_date) ? ` (${releaseYear(m.release_date)})` : ""}`}
                        className="text-left disabled:cursor-default"
                      >
                        <div className="relative aspect-[2/3] w-full overflow-hidden rounded-lg bg-background">
                          {posterUrl(m.poster_path) && <Image src={posterUrl(m.poster_path)!} alt="" fill sizes="(min-width: 768px) 120px, 30vw" className="object-cover" />}
                          {added && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/60">
                              <Check className="h-6 w-6 text-accent-bright" />
                            </div>
                          )}
                        </div>
                        <p className="mt-1 line-clamp-1 text-xs text-white">{m.title}</p>
                        <p className="text-[11px] text-muted">{releaseYear(m.release_date) || "—"}</p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={() => setShowSearch(true)}
              className="rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-bright"
            >
              + Add Movies
            </button>
          )}
        </div>
      )}

      {items.length === 0 ? (
        <p className="text-sm text-muted">No movies in this list yet.</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {items.map((movie) => (
            <div key={movie.id} className="group relative">
              <Link href={`/movie/${movie.id}`}>
                <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl bg-surface-card ring-1 ring-surface-border">
                  {posterUrl(movie.poster_path) && <Image src={posterUrl(movie.poster_path)!} alt={movie.title} fill className="object-cover" sizes="18vw" />}
                </div>
                <p className="mt-2 line-clamp-1 text-sm text-white">{movie.title}</p>
                <p className="text-xs text-muted">{releaseYear(movie.release_date)}</p>
              </Link>
              {isOwner && (
                <button
                  onClick={() => removeMovie(movie.id)}
                  aria-label="Remove from list"
                  className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 transition hover-reveal"
                >
                  <Trash2 className="h-3.5 w-3.5 text-white" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
