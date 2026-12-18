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
    <section className="mb-12">
      <div className="mb-4 flex items-end justify-between gap-4">
        <h2 className="text-lg font-semibold text-white sm:text-[22px]">{title}</h2>
        <div className="flex shrink-0 items-center gap-3">
          {seeAllHref && (
            <Link href={seeAllHref} className="text-[13px] font-medium text-white/50 transition hover:text-white">
              See all
            </Link>
          )}
          <div className="hidden gap-1 sm:flex">
            <button
              onClick={() => scroll(-1)}
              aria-label="Scroll left"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-white/[0.08] text-white/50 transition hover:border-white/20 hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => scroll(1)}
              aria-label="Scroll right"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-white/[0.08] text-white/50 transition hover:border-white/20 hover:text-white"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
      <div ref={scrollerRef} className="scrollbar-none -mx-4 flex snap-x gap-3 overflow-x-auto scroll-px-4 px-4 pb-1 sm:-mx-6 sm:gap-4 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:scroll-px-0 lg:px-0">
        {movies.map((movie) => (
          <div key={movie.id} className="w-[30vw] max-w-[150px] shrink-0 snap-start sm:w-40 sm:max-w-none lg:w-44">
            <MovieCard movie={movie} isAuthenticated={isAuthenticated} inWatchlist={watchlistIds.has(movie.id)} />
          </div>
        ))}
      </div>
    </section>
  );
}
