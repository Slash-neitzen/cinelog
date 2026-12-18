import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Star, Clock, Calendar, Globe2, Popcorn } from "lucide-react";
import { getMovieDetails } from "@/lib/tmdb/movies";
import { getSimilarAndRecommended } from "@/lib/tmdb/recommendations";
import { backdropUrl, formatRuntime, posterUrl, releaseYear } from "@/lib/tmdb/images";
import { isTMDBConfigured, TMDBError } from "@/lib/tmdb/client";
import { getSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getRecommendations } from "@/lib/recommendations/engine";
import { discoverByGenreBlend } from "@/lib/tmdb/recommendations";
import { MovieActions } from "@/components/movie/movie-actions";
import { MovieCarousel } from "@/components/movie/movie-carousel";
import { CastCarousel } from "@/components/movie/cast-carousel";
import { WhereToWatch } from "@/components/movie/where-to-watch";
import { ReviewForm } from "@/components/reviews/review-form";
import { ReviewCard, type ReviewData } from "@/components/reviews/review-card";
import { RecommendationCard } from "@/components/recommendations/recommendation-card";
import { EmptyState } from "@/components/ui/empty-state";
import { SetupNotice } from "@/components/ui/setup-notice";
import { MessageSquareOff } from "lucide-react";
import { cn } from "@/lib/utils/cn";

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "cast", label: "Cast & crew" },
  { key: "reviews", label: "Reviews" },
  { key: "similar", label: "Similar films" },
  { key: "ai", label: "For you" },
  { key: "watch", label: "Where to watch" },
];

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  if (!isTMDBConfigured()) return { title: "Movie" };
  try {
    const movie = await getMovieDetails(Number(params.id));
    return {
      title: movie.title,
      description: movie.overview?.slice(0, 155),
      openGraph: {
        title: movie.title,
        description: movie.overview?.slice(0, 155),
        images: movie.backdrop_path ? [backdropUrl(movie.backdrop_path, "w1280")!] : undefined,
      },
    };
  } catch {
    return { title: "Movie" };
  }
}

export default async function MovieDetailsPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: Record<string, string | undefined>;
}) {
  if (!isTMDBConfigured()) {
    return (
      <div className="mx-auto max-w-2xl py-16">
        <SetupNotice what="TMDB" />
      </div>
    );
  }

  const movieId = Number(params.id);
  if (!Number.isFinite(movieId)) notFound();

  let movie;
  try {
    movie = await getMovieDetails(movieId);
  } catch (err) {
    if (err instanceof TMDBError && err.status === 404) notFound();
    throw err;
  }

  const session = await getSession().catch(() => null);
  const supabase = createClient();

  const tab = TABS.some((t) => t.key === searchParams.tab) ? searchParams.tab! : "overview";

  let inWatchlist = false;
  let userRating: number | null = null;
  if (session) {
    const [{ data: watchlist }, { data: rating }] = await Promise.all([
      supabase.from("watchlists").select("id").eq("user_id", session.userId).eq("name", "My Watchlist").maybeSingle(),
      supabase.from("ratings").select("rating").eq("user_id", session.userId).eq("movie_id", movieId).maybeSingle(),
    ]);
    userRating = rating?.rating ?? null;
    if (watchlist) {
      const { data: item } = await supabase.from("watchlist_items").select("id").eq("watchlist_id", watchlist.id).eq("movie_id", movieId).maybeSingle();
      inWatchlist = !!item;
    }
  }

  const director = movie.credits?.crew.find((c) => c.job === "Director");
  const writers = movie.credits?.crew.filter((c) => c.job === "Screenplay" || c.job === "Writer" || c.job === "Story") ?? [];
  const backdrop = backdropUrl(movie.backdrop_path, "w1280");
  const poster = posterUrl(movie.poster_path, "w500");

  return (
    <div>
      <div className="relative -mx-4 -mt-6 overflow-hidden sm:-mx-6 lg:-mx-10">
        {backdrop && <Image src={backdrop} alt="" fill priority className="object-cover object-[center_25%]" sizes="100vw" />}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/75 to-background/30" />
        <div className="absolute inset-0 bg-gradient-to-r from-background/70 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-background to-transparent" />
        <div className="relative px-4 pb-10 pt-28 sm:px-6 lg:px-10 lg:pt-36">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:gap-8">
            {poster && (
              <div className="relative hidden aspect-[2/3] w-44 shrink-0 overflow-hidden rounded-md shadow-[0_24px_48px_-16px_rgba(0,0,0,0.8)] ring-1 ring-white/10 sm:block lg:w-52">
                <Image src={poster} alt={`${movie.title} poster`} fill priority sizes="208px" className="object-cover" />
              </div>
            )}
            <div className="flex-1" id="overview">
              <h1 className="text-balance text-[34px] font-semibold leading-[1.05] text-white sm:text-5xl">{movie.title}</h1>
              {movie.tagline && <p className="mt-2 text-[15px] text-white/55">{movie.tagline}</p>}
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/65">
                <span className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" /> {releaseYear(movie.release_date)}
                </span>
                {movie.runtime && (
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" /> {formatRuntime(movie.runtime)}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <Globe2 className="h-3.5 w-3.5" /> {movie.original_language.toUpperCase()}
                </span>
                <span className="flex items-center gap-1 font-semibold tabular-nums text-white">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {movie.vote_average.toFixed(1)}
                  <span className="font-normal text-white/45">({movie.vote_count.toLocaleString()})</span>
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {movie.genres.map((g) => (
                  <span key={g.id} className="rounded border border-white/15 px-2 py-0.5 text-xs text-white/75">
                    {g.name}
                  </span>
                ))}
              </div>
              <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-white/75">{movie.overview}</p>

              <div className="mt-6">
                <MovieActions
                  movieId={movie.id}
                  movieTitle={movie.title}
                  movieSummary={{
                    title: movie.title,
                    poster_path: movie.poster_path,
                    release_date: movie.release_date,
                    vote_average: movie.vote_average,
                    genre_ids: movie.genres.map((g) => g.id),
                  }}
                  isAuthenticated={!!session}
                  initialInWatchlist={inWatchlist}
                  initialRating={userRating}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="scrollbar-none mt-2 flex gap-6 overflow-x-auto border-b border-white/[0.07]">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/movie/${movie.id}?tab=${t.key}`}
            scroll={false}
            aria-current={tab === t.key ? "page" : undefined}
            className={cn(
              "-mb-px whitespace-nowrap border-b-2 py-3 text-sm font-medium transition-colors",
              tab === t.key ? "border-accent text-white" : "border-transparent text-white/50 hover:text-white"
            )}
          >
            {t.label}
          </Link>
        ))}
      </div>

      <div className="py-8">
        {tab === "overview" && <OverviewTab movie={movie} director={director?.name} writers={writers.map((w) => w.name)} />}
        {tab === "cast" && <CastCarousel cast={movie.credits?.cast ?? []} />}
        {tab === "reviews" && <ReviewsTab movieId={movie.id} isAuthenticated={!!session} userId={session?.userId} userRating={userRating} />}
        {tab === "similar" && <SimilarTab movieId={movie.id} isAuthenticated={!!session} />}
        {tab === "ai" && <AITab movieId={movie.id} genreIds={movie.genres.map((g) => g.id)} isAuthenticated={!!session} userId={session?.userId} />}
        {tab === "watch" && <WhereToWatch region={movie["watch/providers"]?.results?.US} />}
      </div>
    </div>
  );
}

function OverviewTab({ movie, director, writers }: { movie: Awaited<ReturnType<typeof getMovieDetails>>; director?: string; writers: string[] }) {
  return (
    <div className="grid gap-8 sm:grid-cols-3">
      <div className="space-y-4 sm:col-span-2">
        <div>
          <h3 className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/40">Director</h3>
          <p className="mt-1 text-[15px] text-white/90">{director ?? "Unknown"}</p>
        </div>
        {writers.length > 0 && (
          <div>
            <h3 className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/40">Writers</h3>
            <p className="mt-1 text-[15px] text-white/90">{writers.join(", ")}</p>
          </div>
        )}
        <div>
          <h3 className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/40">Top cast</h3>
          <p className="mt-1 text-[15px] text-white/90">{(movie.credits?.cast ?? []).slice(0, 5).map((c) => c.name).join(", ") || "N/A"}</p>
        </div>
      </div>
      <div className="space-y-4">
        <div>
          <h3 className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/40">Production</h3>
          <p className="mt-1 text-[15px] text-white/90">{movie.production_companies.map((c) => c.name).slice(0, 3).join(", ") || "N/A"}</p>
        </div>
        <div>
          <h3 className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/40">Languages</h3>
          <p className="mt-1 text-[15px] text-white/90">{movie.spoken_languages.map((l) => l.english_name).join(", ") || "N/A"}</p>
        </div>
        <div>
          <h3 className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/40">Status</h3>
          <p className="mt-1 text-[15px] text-white/90">{movie.status}</p>
        </div>
      </div>
    </div>
  );
}

async function ReviewsTab({
  movieId,
  isAuthenticated,
  userId,
  userRating,
}: {
  movieId: number;
  isAuthenticated: boolean;
  userId?: string;
  userRating: number | null;
}) {
  const supabase = createClient();
  const { data: reviewRows } = await supabase
    .from("reviews")
    .select("*, profiles(username, full_name, avatar_url), likes(user_id), comments(id)")
    .eq("movie_id", movieId)
    .eq("is_flagged", false)
    .order("created_at", { ascending: false });

  const reviews: ReviewData[] = (reviewRows ?? []).map((r: any) => ({
    id: r.id,
    body: r.body,
    rating: r.rating,
    created_at: r.created_at,
    user_id: r.user_id,
    profiles: r.profiles,
    likeCount: r.likes?.length ?? 0,
    commentCount: r.comments?.length ?? 0,
    likedByMe: userId ? (r.likes ?? []).some((l: any) => l.user_id === userId) : false,
  }));

  const existingReview = reviews.find((r) => r.user_id === userId);

  return (
    <div className="mx-auto max-w-2xl">
      {isAuthenticated ? (
        <ReviewForm movieId={movieId} initialRating={existingReview?.rating ?? userRating} initialBody={existingReview?.body} />
      ) : (
        <EmptyState icon={MessageSquareOff} title="Log in to write a review" description="Join CineLog to share your thoughts on this movie." />
      )}
      {reviews.length === 0 ? (
        <EmptyState icon={MessageSquareOff} title="No reviews yet" description="Be the first to share what you thought." />
      ) : (
        <div className="space-y-3">
          {reviews.map((r) => (
            <ReviewCard key={r.id} review={r} isAuthenticated={isAuthenticated} />
          ))}
        </div>
      )}
    </div>
  );
}

async function SimilarTab({ movieId, isAuthenticated }: { movieId: number; isAuthenticated: boolean }) {
  const results = await getSimilarAndRecommended(movieId);
  if (results.length === 0) {
    return <EmptyState icon={MessageSquareOff} title="No similar movies found" description="TMDB doesn't have similar-title data for this movie yet." />;
  }
  return <MovieCarousel title="" movies={results} isAuthenticated={isAuthenticated} />;
}

async function AITab({
  movieId,
  genreIds,
  isAuthenticated,
  userId,
}: {
  movieId: number;
  genreIds: number[];
  isAuthenticated: boolean;
  userId?: string;
}) {
  const supabase = createClient();

  if (userId) {
    const [themes, sameDirector] = await Promise.all([
      getRecommendations(supabase, userId, "similar_themes", { referenceMovieId: movieId }),
      getRecommendations(supabase, userId, "same_director", { referenceMovieId: movieId }),
    ]);
    const combined = [...themes.movies, ...sameDirector.movies].slice(0, 10);
    const watchlistIds = new Set<number>();

    if (combined.length === 0) {
      return <EmptyState icon={Popcorn} title="Not enough data yet" description="Rate a few more films and this tab gets more personal." />;
    }
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {combined.map((r) => (
          <RecommendationCard key={r.movie.id} movie={r.movie} explanation={r.explanation} isAuthenticated={isAuthenticated} inWatchlist={watchlistIds.has(r.movie.id)} />
        ))}
      </div>
    );
  }

  const generic = await discoverByGenreBlend(genreIds, [movieId]);
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {generic.slice(0, 10).map((movie) => (
        <RecommendationCard
          key={movie.id}
          movie={movie}
          explanation="Shares genres with this movie. Log in for picks based on your own ratings."
          isAuthenticated={isAuthenticated}
          inWatchlist={false}
        />
      ))}
    </div>
  );
}
