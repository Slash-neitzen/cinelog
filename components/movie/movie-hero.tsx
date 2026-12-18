import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Star } from "lucide-react";
import { backdropUrl, releaseYear } from "@/lib/tmdb/images";
import type { TMDBMovieSummary } from "@/types/tmdb";

/** Full-width banner for the week's top trending film. Bleeds to the edges of the main column. */
export function MovieHero({ movie }: { movie: TMDBMovieSummary }) {
  const backdrop = backdropUrl(movie.backdrop_path, "w1280");
  const year = releaseYear(movie.release_date);

  return (
    <section className="relative -mx-4 -mt-6 h-[62vh] min-h-[380px] max-h-[640px] overflow-hidden sm:-mx-6 lg:-mx-10">
      {backdrop && <Image src={backdrop} alt="" fill priority sizes="100vw" className="object-cover object-[center_25%]" />}
      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/30 to-background/10" />
      <div className="absolute inset-0 bg-gradient-to-r from-background/85 via-background/20 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-background to-transparent" />

      <div className="absolute inset-x-0 bottom-0 px-4 pb-8 sm:px-6 sm:pb-10 lg:px-10 lg:pb-12">
        <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-white/60">
          <span className="text-brand">No. 1</span> trending this week
        </p>
        <h1 className="mt-3 max-w-3xl text-balance text-[34px] font-semibold leading-[1.02] text-white sm:text-5xl lg:text-6xl">{movie.title}</h1>
        <div className="mt-3 flex items-center gap-2.5 text-sm text-white/70">
          {year && <span>{year}</span>}
          {movie.vote_average > 0 && (
            <>
              <span aria-hidden className="h-1 w-1 rounded-full bg-white/30" />
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden />
                {movie.vote_average.toFixed(1)}
                <span className="sr-only">out of 10</span>
              </span>
            </>
          )}
        </div>
        {movie.overview && <p className="mt-4 line-clamp-2 max-w-xl text-[15px] leading-relaxed text-white/70 sm:line-clamp-3">{movie.overview}</p>}
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href={`/movie/${movie.id}`}
            className="inline-flex h-11 items-center gap-2 rounded-md bg-white px-5 text-sm font-semibold text-black transition hover:bg-white/85"
          >
            View film <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/discover?sort=trending"
            className="inline-flex h-11 items-center rounded-md border border-white/20 bg-black/20 px-5 text-sm font-semibold text-white backdrop-blur transition hover:border-white/40 hover:bg-white/10"
          >
            More trending
          </Link>
        </div>
      </div>
    </section>
  );
}
