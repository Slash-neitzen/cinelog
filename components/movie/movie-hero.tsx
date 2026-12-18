"use client";

import Image from "next/image";
import Link from "next/link";
import { Play, Info } from "lucide-react";
import { backdropUrl, releaseYear } from "@/lib/tmdb/images";
import type { TMDBMovieSummary } from "@/types/tmdb";

export function MovieHero({ movie }: { movie: TMDBMovieSummary }) {
  const backdrop = backdropUrl(movie.backdrop_path, "w1280");
  return (
    <div className="relative h-[46vh] min-h-[320px] w-full overflow-hidden rounded-2xl sm:h-[52vh]">
      {backdrop && (
        <Image src={backdrop} alt={movie.title} fill priority sizes="100vw" className="object-cover" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-r from-background/80 via-transparent to-transparent" />
      <div className="absolute bottom-0 left-0 max-w-xl p-6 sm:p-10">
        <span className="mb-3 inline-block rounded-full bg-accent/15 px-3 py-1 text-xs font-semibold text-accent-bright">
          In Theaters &middot; {releaseYear(movie.release_date)}
        </span>
        <h1 className="text-balance text-3xl font-bold text-white sm:text-5xl">{movie.title}</h1>
        <p className="mt-3 line-clamp-2 text-sm text-white/80 sm:text-base">{movie.overview}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href={`/movie/${movie.id}`}
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-accent-bright"
          >
            <Play className="h-4 w-4 fill-current" /> View Details
          </Link>
          <Link
            href={`/movie/${movie.id}#overview`}
            className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
          >
            <Info className="h-4 w-4" /> More Info
          </Link>
        </div>
      </div>
    </div>
  );
}
