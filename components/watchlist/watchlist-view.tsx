"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, Trash2, Bookmark } from "lucide-react";
import { posterUrl, releaseYear } from "@/lib/tmdb/images";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils/cn";

export interface WatchlistEntry {
  movieId: number;
  addedAt: string;
  watched: boolean;
  title: string;
  posterPath: string | null;
  releaseDate: string | null;
  voteAverage: number | null;
  genres: string[];
}

type SortKey = "added" | "title" | "rating" | "year";
type FilterKey = "all" | "watched" | "unwatched";

export function WatchlistView({ initialEntries }: { initialEntries: WatchlistEntry[] }) {
  const [entries, setEntries] = useState(initialEntries);
  const [sort, setSort] = useState<SortKey>("added");
  const [filter, setFilter] = useState<FilterKey>("all");
  const { toast } = useToast();

  const visible = useMemo(() => {
    let list = entries;
    if (filter === "watched") list = list.filter((e) => e.watched);
    if (filter === "unwatched") list = list.filter((e) => !e.watched);
    const sorted = [...list];
    if (sort === "title") sorted.sort((a, b) => a.title.localeCompare(b.title));
    if (sort === "rating") sorted.sort((a, b) => (b.voteAverage ?? 0) - (a.voteAverage ?? 0));
    if (sort === "year") sorted.sort((a, b) => (b.releaseDate ?? "").localeCompare(a.releaseDate ?? ""));
    if (sort === "added") sorted.sort((a, b) => new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime());
    return sorted;
  }, [entries, sort, filter]);

  async function toggleWatched(movieId: number, watched: boolean) {
    setEntries((prev) => prev.map((e) => (e.movieId === movieId ? { ...e, watched } : e)));
    try {
      const res = await fetch("/api/watchlist", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ movieId, watched }),
      });
      if (!res.ok) throw new Error();
    } catch {
      setEntries((prev) => prev.map((e) => (e.movieId === movieId ? { ...e, watched: !watched } : e)));
      toast("Couldn't update", "error");
    }
  }

  async function remove(movieId: number) {
    const prev = entries;
    setEntries((p) => p.filter((e) => e.movieId !== movieId));
    try {
      const res = await fetch("/api/watchlist", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ movieId }),
      });
      if (!res.ok) throw new Error();
      toast("Removed from watchlist", "success");
    } catch {
      setEntries(prev);
      toast("Couldn't remove movie", "error");
    }
  }

  const selectClass = "rounded-lg border border-surface-border bg-surface-card px-3 py-2 text-sm text-white outline-none focus:border-accent";

  return (
    <div className="mt-6">
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <select className={selectClass} value={filter} onChange={(e) => setFilter(e.target.value as FilterKey)}>
          <option value="all">All Movies</option>
          <option value="watched">Watched</option>
          <option value="unwatched">Not Watched</option>
        </select>
        <select className={selectClass} value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
          <option value="added">Recently Added</option>
          <option value="title">Title A-Z</option>
          <option value="rating">Highest Rated</option>
          <option value="year">Newest Release</option>
        </select>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="Your watchlist is empty"
          description="Browse movies and tap the bookmark icon to save them here."
          action={
            <Link href="/discover" className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-bright">
              Discover movies
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {visible.map((entry) => {
            const poster = posterUrl(entry.posterPath, "w342");
            return (
              <div key={entry.movieId} className="group relative">
                <Link href={`/movie/${entry.movieId}`} className="block">
                  <div className={cn("relative aspect-[2/3] w-full overflow-hidden rounded-xl bg-surface-card ring-1 ring-surface-border", entry.watched && "opacity-60")}>
                    {poster && <Image src={poster} alt={entry.title} fill className="object-cover" sizes="18vw" />}
                    {entry.watched && (
                      <div className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-accent">
                        <Check className="h-3.5 w-3.5 text-white" />
                      </div>
                    )}
                  </div>
                  <p className="mt-2 line-clamp-1 text-sm font-medium text-white">{entry.title}</p>
                  <p className="text-xs text-muted">
                    {releaseYear(entry.releaseDate)} {entry.genres[0] ? `· ${entry.genres[0]}` : ""}
                  </p>
                </Link>
                <div className="mt-2 flex gap-2">
                  <button
                    onClick={() => toggleWatched(entry.movieId, !entry.watched)}
                    className="flex-1 rounded-lg border border-surface-border py-1.5 text-xs font-medium text-white hover:bg-surface-card"
                  >
                    {entry.watched ? "Mark unwatched" : "Mark watched"}
                  </button>
                  <button
                    onClick={() => remove(entry.movieId)}
                    aria-label="Remove from watchlist"
                    className="rounded-lg border border-surface-border p-1.5 text-muted hover:border-red-500/40 hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
