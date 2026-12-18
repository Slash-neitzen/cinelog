"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Search, Trash2, X } from "lucide-react";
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
  const { toast } = useToast();

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }
    const t = setTimeout(() => {
      fetch(`/api/movies/search?q=${encodeURIComponent(query)}`)
        .then((r) => r.json())
        .then((d) => setResults(d.results ?? []));
    }, 300);
    return () => clearTimeout(t);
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
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search movies to add..."
                    className="w-full rounded-lg border border-surface-border bg-background py-2 pl-9 pr-3 text-sm text-white outline-none focus:border-accent"
                  />
                </div>
                <button onClick={() => setShowSearch(false)} className="ml-3 text-muted hover:text-white">
                  <X className="h-5 w-5" />
                </button>
              </div>
              {results.length > 0 && (
                <div className="grid grid-cols-4 gap-3 sm:grid-cols-6">
                  {results.slice(0, 12).map((m) => (
                    <button key={m.id} onClick={() => addMovie(m)} className="text-left">
                      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-lg bg-background">
                        {posterUrl(m.poster_path) && <Image src={posterUrl(m.poster_path)!} alt={m.title} fill className="object-cover" />}
                      </div>
                      <p className="mt-1 line-clamp-1 text-xs text-white">{m.title}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={() => setShowSearch(true)}
              className="rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-black hover:bg-accent-bright"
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
                  className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 opacity-0 transition group-hover:opacity-100"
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
