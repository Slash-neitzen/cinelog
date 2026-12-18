"use client";

import { useRef } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { MovieCard } from "./movie-card";
import type { DisplayMovie } from "@/types/ui";

export function MovieCarousel({
  title,
  movies,
  seeAllHref,
  isAuthenticated = false,
  watchlistIds = new Set<number>(),
}: {
  title: string;
  movies: DisplayMovie[];
  seeAllHref?: string;
  isAuthenticated?: boolean;
  watchlistIds?: Set<number>;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  function scroll(dir: 1 | -1) {
    scrollerRef.current?.scrollBy({ left: dir * 640, behavior: "smooth" });
  }

  if (movies.length === 0) return null;

  return (
    <section className="mb-10">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-white sm:text-xl">{title}</h2>
        <div className="flex items-center gap-2">
          {seeAllHref && (
            <Link href={seeAllHref} className="text-sm font-medium text-accent hover:text-accent-bright">
              See all
            </Link>
          )}
          <div className="hidden gap-1 sm:flex">
            <button
              onClick={() => scroll(-1)}
              aria-label="Scroll left"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-surface-border text-muted hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => scroll(1)}
              aria-label="Scroll right"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-surface-border text-muted hover:text-white"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
      <div ref={scrollerRef} className="scrollbar-none flex gap-4 overflow-x-auto pb-1">
        {movies.map((movie) => (
          <div key={movie.id} className="w-32 shrink-0 sm:w-40 lg:w-44">
            <MovieCard movie={movie} isAuthenticated={isAuthenticated} inWatchlist={watchlistIds.has(movie.id)} />
          </div>
        ))}
      </div>
    </section>
  );
}
