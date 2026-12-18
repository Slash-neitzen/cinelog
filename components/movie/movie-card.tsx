"use client";

import Image from "next/image";
import Link from "next/link";
import { Star, Film } from "lucide-react";
import { posterUrl, releaseYear } from "@/lib/tmdb/images";
import { WatchlistButton } from "./watchlist-button";
import type { DisplayMovie } from "@/types/ui";
import { cn } from "@/lib/utils/cn";

interface MovieCardProps {
  movie: DisplayMovie;
  isAuthenticated?: boolean;
  inWatchlist?: boolean;
  className?: string;
  priority?: boolean;
}

export function MovieCard({ movie, isAuthenticated = false, inWatchlist = false, className, priority = false }: MovieCardProps) {
  const poster = posterUrl(movie.poster_path, "w342");

  return (
    <Link
      href={`/movie/${movie.id}`}
      className={cn("group block w-full focus-visible:outline-none", className)}
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl bg-surface-card shadow-card ring-1 ring-surface-border transition duration-300 group-hover:-translate-y-1 group-hover:ring-accent/50 group-hover:shadow-glow">
        {poster ? (
          <Image
            src={poster}
            alt={movie.title}
            fill
            sizes="(max-width: 640px) 45vw, (max-width: 1024px) 22vw, 16vw"
            className="object-cover transition duration-300 group-hover:scale-105"
            priority={priority}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-surface-card">
            <Film className="h-8 w-8 text-muted" />
          </div>
        )}
        <div className="absolute right-2 top-2 opacity-0 transition group-hover:opacity-100">
          <WatchlistButton
            movieId={movie.id}
            movieSummary={{
              title: movie.title,
              poster_path: movie.poster_path,
              release_date: movie.release_date,
              vote_average: movie.vote_average,
              genre_ids: movie.genre_ids,
            }}
            initialInWatchlist={inWatchlist}
            isAuthenticated={isAuthenticated}
            variant="icon"
          />
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/80 to-transparent" />
        {typeof movie.vote_average === "number" && movie.vote_average > 0 && (
          <div className="absolute bottom-2 left-2 flex items-center gap-1 rounded-md bg-black/70 px-1.5 py-0.5 text-xs font-semibold text-accent-bright backdrop-blur">
            <Star className="h-3 w-3 fill-current" />
            {movie.vote_average.toFixed(1)}
          </div>
        )}
      </div>
      <div className="mt-2 space-y-0.5">
        <h3 className="line-clamp-1 text-sm font-medium text-white group-hover:text-accent-bright">{movie.title}</h3>
        <p className="text-xs text-muted">
          {releaseYear(movie.release_date)}
          {movie.genreNames?.length ? ` · ${movie.genreNames.slice(0, 1).join("")}` : ""}
        </p>
      </div>
    </Link>
  );
}
