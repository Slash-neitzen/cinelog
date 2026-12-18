import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Star, Clock, Calendar, Globe2 } from "lucide-react";
import { getMovieDetails } from "@/lib/tmdb/movies";
import { getSimilarAndRecommended } from "@/lib/tmdb/recommendations";
import { backdropUrl, formatRuntime, posterUrl, releaseYear } from "@/lib/tmdb/images";
import { isTMDBConfigured, TMDBError } from "@/lib/tmdb/client";
import { getSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { cacheMovie } from "@/lib/movies/cache";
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
import { MessageSquareOff, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils/cn";

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "cast", label: "Cast & Crew" },
  { key: "reviews", label: "Reviews" },
  { key: "similar", label: "Similar Movies" },
  { key: "ai", label: "AI Recommendations" },
  { key: "watch", label: "Where to Watch" },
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
  await cacheMovie(supabase, movie).catch(() => {});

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
        {backdrop && <Image src={backdrop} alt={movie.title} fill priority className="object-cover" sizes="100vw" />}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-background/20" />
        <div className="relative px-4 pb-8 pt-24 sm:px-6 lg:px-10">
          <div className="flex flex-col gap-6 sm:flex-row">
            {poster && (
              <div className="relative hidden h-64 w-44 shrink-0 overflow-hidden rounded-xl shadow-card ring-1 ring-white/10 sm:block">
                <Image src={poster} alt={movie.title} fill className="object-cover" />
              </div>
            )}
            <div className="flex-1" id="overview">
              <h1 className="text-balance text-3xl font-bold text-white sm:text-4xl">{movie.title}</h1>
              {movie.tagline && <p className="mt-1 italic text-muted">{movie.tagline}</p>}
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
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
                <span className="flex items-center gap-1 font-semibold text-accent-bright">
                  <Star className="h-3.5 w-3.5 fill-current" /> {movie.vote_average.toFixed(1)}/10
                  <span className="font-normal text-muted">({movie.vote_count.toLocaleString()})</span>
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {movie.genres.map((g) => (
                  <span key={g.id} className="rounded-full bg-white/10 px-3 py-1 text-xs text-white">
                    {g.name}
                  </span>
                ))}
              </div>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">{movie.overview}</p>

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

      <div className="mt-6 flex gap-1 overflow-x-auto border-b border-surface-border">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/movie/${movie.id}?tab=${t.key}`}
            scroll={false}
            className={cn(
              "whitespace-nowrap px-4 py-2.5 text-sm font-medium",
              tab === t.key ? "border-b-2 border-accent text-white" : "text-muted hover:text-white"
            )}
          >
            {t.label}
          </Link>
        ))}
      </div>

      <div className="py-6">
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
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Director</h3>
          <p className="text-white">{director ?? "Unknown"}</p>
        </div>
        {writers.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Writers</h3>
            <p className="text-white">{writers.join(", ")}</p>
          </div>
        )}
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Top Cast</h3>
          <p className="text-white">{(movie.credits?.cast ?? []).slice(0, 5).map((c) => c.name).join(", ") || "N/A"}</p>
        </div>
      </div>
      <div className="space-y-4">
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Production</h3>
          <p className="text-white">{movie.production_companies.map((c) => c.name).slice(0, 3).join(", ") || "N/A"}</p>
        </div>
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Languages</h3>
          <p className="text-white">{movie.spoken_languages.map((l) => l.english_name).join(", ") || "N/A"}</p>
        </div>
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Status</h3>
          <p className="text-white">{movie.status}</p>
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
      return <EmptyState icon={Sparkles} title="Not enough data yet" description="Rate a few more movies to unlock richer AI recommendations." />;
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
          explanation="Shares genres with this movie. Log in for personalized, taste-based AI recommendations."
          isAuthenticated={isAuthenticated}
          inWatchlist={false}
        />
      ))}
    </div>
  );
}
