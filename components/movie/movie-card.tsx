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
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl bg-surface-card shadow-[0_12px_30px_-16px_rgba(0,0,0,0.8)] ring-1 ring-inset ring-white/[0.08] transition duration-300 group-hover:ring-white/30">
        {poster ? (
          <Image
            src={poster}
            alt={movie.title}
            fill
            sizes="(max-width: 640px) 45vw, (max-width: 1024px) 22vw, 16vw"
            className="object-cover transition duration-500 group-hover:scale-[1.03]"
            priority={priority}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-surface-card">
            <Film className="h-8 w-8 text-muted" />
          </div>
        )}
        <div className="hover-reveal absolute right-2 top-2 transition">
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
                {typeof movie.vote_average === "number" && movie.vote_average > 0 && (
          <div className="glass absolute bottom-1.5 left-1.5 flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums text-white">
            <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
            {movie.vote_average.toFixed(1)}
          </div>
        )}
      </div>
      <div className="mt-2.5 space-y-0.5">
        <h3 className="line-clamp-1 text-[13.5px] font-medium text-white/90 group-hover:text-white">{movie.title}</h3>
        <p className="text-xs text-white/45">
          {releaseYear(movie.release_date)}
          {movie.genreNames?.length ? ` · ${movie.genreNames.slice(0, 1).join("")}` : ""}
        </p>
      </div>
    </Link>
  );
}
