import Link from "next/link";
import { Users } from "lucide-react";
import { isTMDBConfigured } from "@/lib/tmdb/client";
import { getNowPlaying, getPopular, getTopRated, getTrending } from "@/lib/tmdb/movies";
import { discoverMovies } from "@/lib/tmdb/discover";
import { getSimilarAndRecommended } from "@/lib/tmdb/recommendations";
import { getSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getUserWatchlistIds } from "@/lib/movies/watchlist-ids";
import { getRecommendations } from "@/lib/recommendations/engine";
import { getActivityFeed } from "@/lib/social/activity";
import { MovieHero } from "@/components/movie/movie-hero";
import { MovieCarousel } from "@/components/movie/movie-carousel";
import { ActivityCard } from "@/components/profile/activity-card";
import { EmptyState } from "@/components/ui/empty-state";
import { SetupNotice } from "@/components/ui/setup-notice";

export const revalidate = 1800;

const EMPTY_PAGE = { page: 1, results: [], total_pages: 0, total_results: 0 };

export default async function HomePage() {
  if (!isTMDBConfigured()) {
    return (
      <div className="mx-auto max-w-2xl py-16">
        <SetupNotice what="TMDB" />
      </div>
    );
  }

  const session = await getSession().catch(() => null);
  const supabase = createClient();

  const [trending, popular, topRated, nowPlaying] = await Promise.all([
    // One row failing (for example a brief TMDB outage) shouldn't take the whole page down.
    getTrending("week").catch(() => EMPTY_PAGE),
    getPopular().catch(() => EMPTY_PAGE),
    getTopRated().catch(() => EMPTY_PAGE),
    getNowPlaying().catch(() => EMPTY_PAGE),
  ]);

  const watchlistIds = session ? await getUserWatchlistIds(supabase, session.userId) : new Set<number>();

  let forYou: Awaited<ReturnType<typeof getRecommendations>> | null = null;
  let hiddenGems: Awaited<ReturnType<typeof getRecommendations>> | null = null;
  let becauseYouWatched: { title: string; movies: Awaited<ReturnType<typeof getSimilarAndRecommended>> } | null = null;
  let activity: Awaited<ReturnType<typeof getActivityFeed>> = [];

  if (session) {
    const [forYouRes, hiddenGemsRes, { data: topRating }, { data: follows }] = await Promise.all([
      getRecommendations(supabase, session.userId, "for_you").catch(() => null),
      getRecommendations(supabase, session.userId, "hidden_gems").catch(() => null),
      supabase.from("ratings").select("movie_id, rating, movies(title)").eq("user_id", session.userId).gte("rating", 4).order("rating", { ascending: false }).limit(1),
      supabase.from("follows").select("following_id").eq("follower_id", session.userId),
    ]);
    forYou = forYouRes;
    hiddenGems = hiddenGemsRes;

    const followingIds = (follows ?? []).map((f) => f.following_id);
    activity = await getActivityFeed(supabase, followingIds, 8).catch(() => []);

    const topMovie = topRating?.[0];
    if (topMovie) {
      const movieTitle = Array.isArray(topMovie.movies) ? (topMovie.movies[0] as any)?.title : (topMovie.movies as any)?.title;
      const similar = await getSimilarAndRecommended(topMovie.movie_id);
      becauseYouWatched = { title: movieTitle ?? "that movie", movies: similar.slice(0, 12) };
    }
  } else {
    // Well-rated films with a modest audience: enough votes to trust the score, no
    // concerts, documentaries or TV movies.
    const generalHiddenGems = await discoverMovies({
      minRating: 7.2,
      voteCountGte: 300,
      voteCountLte: 2500,
      minRuntime: 75,
      withoutGenreIds: [99, 10402, 10770],
      sortBy: "vote_average.desc",
    });
    hiddenGems = { movies: generalHiddenGems.results.map((m) => ({ movie: m, explanation: "", score: 0 })) };
  }

  const heroMovie = trending.results[0];

  return (
    <div>
      {heroMovie && <MovieHero movie={heroMovie} />}

      {!session && (
        <section className="my-10 grid gap-6 border-y border-white/[0.07] py-8 sm:grid-cols-[1fr_auto] sm:items-center">
          <div>
            <h2 className="text-xl font-semibold text-white sm:text-2xl">Your film diary, in one place.</h2>
            <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-white/55">
              Log what you watch, rate it, keep a watchlist, and get picks based on the films you actually liked.
            </p>
          </div>
          <div className="flex gap-3">
            <Link href="/signup" className="inline-flex h-10 items-center rounded-md bg-accent px-4 text-sm font-semibold text-white transition">
              Create free account
            </Link>
            <Link href="/discover" className="inline-flex h-10 items-center rounded-md border border-white/15 px-4 text-sm font-semibold text-white transition hover:border-white/30 hover:bg-white/[0.04]">
              Browse films
            </Link>
          </div>
        </section>
      )}

      <div className="mt-10">
        <MovieCarousel title="Trending this week" movies={trending.results} seeAllHref="/discover?sort=trending" isAuthenticated={!!session} watchlistIds={watchlistIds} />

        {becauseYouWatched && becauseYouWatched.movies.length > 0 && (
          <MovieCarousel title={`Because you watched ${becauseYouWatched.title}`} movies={becauseYouWatched.movies} isAuthenticated watchlistIds={watchlistIds} />
        )}

        {forYou && forYou.movies.length > 0 && (
          <MovieCarousel
            title="Picked for you"
            movies={forYou.movies.map((r) => r.movie)}
            seeAllHref="/recommendations"
            isAuthenticated
            watchlistIds={watchlistIds}
          />
        )}

        <MovieCarousel title="Popular right now" movies={popular.results} seeAllHref="/discover?sort=popular" isAuthenticated={!!session} watchlistIds={watchlistIds} />

        {hiddenGems && hiddenGems.movies.length > 0 && (
          <MovieCarousel title="Hidden gems" movies={hiddenGems.movies.map((r) => r.movie)} isAuthenticated={!!session} watchlistIds={watchlistIds} />
        )}

        <MovieCarousel title="New in cinemas" movies={nowPlaying.results} seeAllHref="/discover?sort=now_playing" isAuthenticated={!!session} watchlistIds={watchlistIds} />

        <MovieCarousel title="All-time favourites" movies={topRated.results} seeAllHref="/discover?sort=top_rated" isAuthenticated={!!session} watchlistIds={watchlistIds} />

        {session && (
          <section className="mb-12">
            <h2 className="mb-4 text-lg font-semibold text-white sm:text-[22px]">From people you follow</h2>
            {activity.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {activity.map((event) => (
                  <ActivityCard key={event.id} event={event} />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Users}
                title="No friend activity yet"
                description="Follow other CineLog members to see what they're watching, rating, and reviewing."
                action={
                  <Link href="/discover" className="inline-flex h-10 items-center rounded-md bg-white px-4 text-sm font-semibold text-black transition hover:bg-white/85">
                    Find people to follow
                  </Link>
                }
              />
            )}
          </section>
        )}
      </div>
    </div>
  );
}
