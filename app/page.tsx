import Link from "next/link";
import { Sparkles, Compass, Users } from "lucide-react";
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
    getTrending("week"),
    getPopular(),
    getTopRated(),
    getNowPlaying(),
  ]);

  const watchlistIds = session ? await getUserWatchlistIds(supabase, session.userId) : new Set<number>();

  let forYou: Awaited<ReturnType<typeof getRecommendations>> | null = null;
  let hiddenGems: Awaited<ReturnType<typeof getRecommendations>> | null = null;
  let becauseYouWatched: { title: string; movies: Awaited<ReturnType<typeof getSimilarAndRecommended>> } | null = null;
  let activity: Awaited<ReturnType<typeof getActivityFeed>> = [];

  if (session) {
    const [forYouRes, hiddenGemsRes, { data: topRating }, { data: follows }] = await Promise.all([
      getRecommendations(supabase, session.userId, "for_you"),
      getRecommendations(supabase, session.userId, "hidden_gems"),
      supabase.from("ratings").select("movie_id, rating, movies(title)").eq("user_id", session.userId).gte("rating", 4).order("rating", { ascending: false }).limit(1),
      supabase.from("follows").select("following_id").eq("follower_id", session.userId),
    ]);
    forYou = forYouRes;
    hiddenGems = hiddenGemsRes;

    const followingIds = (follows ?? []).map((f) => f.following_id);
    activity = await getActivityFeed(supabase, followingIds, 8);

    const topMovie = topRating?.[0];
    if (topMovie) {
      const movieTitle = Array.isArray(topMovie.movies) ? (topMovie.movies[0] as any)?.title : (topMovie.movies as any)?.title;
      const similar = await getSimilarAndRecommended(topMovie.movie_id);
      becauseYouWatched = { title: movieTitle ?? "that movie", movies: similar.slice(0, 12) };
    }
  } else {
    const generalHiddenGems = await discoverMovies({ minRating: 7.2, voteCountGte: 30, voteCountLte: 1200, sortBy: "vote_average.desc" });
    hiddenGems = { movies: generalHiddenGems.results.map((m) => ({ movie: m, explanation: "", score: 0 })) };
  }

  const heroMovie = trending.results[0];

  return (
    <div className="space-y-2">
      {heroMovie && <MovieHero movie={heroMovie} />}

      {!session && (
        <div className="my-8 flex flex-col items-center gap-4 rounded-2xl border border-surface-border bg-surface-card/60 p-8 text-center sm:flex-row sm:justify-between sm:text-left">
          <div>
            <h2 className="text-xl font-bold text-white">Let AI find your next favorite movie.</h2>
            <p className="mt-1 text-sm text-muted">Sign up to get personalized recommendations, track what you watch, and connect with other film lovers.</p>
          </div>
          <div className="flex shrink-0 gap-3">
            <Link href="/signup" className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-black hover:bg-accent-bright">
              <Sparkles className="mr-1.5 inline h-4 w-4" /> Get Recommendations
            </Link>
            <Link href="/discover" className="rounded-lg border border-surface-border px-5 py-2.5 text-sm font-semibold text-white hover:bg-surface">
              <Compass className="mr-1.5 inline h-4 w-4" /> Explore Movies
            </Link>
          </div>
        </div>
      )}

      <div className="mt-8">
        <MovieCarousel title="Trending This Week" movies={trending.results} seeAllHref="/discover?sort=trending" isAuthenticated={!!session} watchlistIds={watchlistIds} />

        {becauseYouWatched && becauseYouWatched.movies.length > 0 && (
          <MovieCarousel title={`Because you watched ${becauseYouWatched.title}`} movies={becauseYouWatched.movies} isAuthenticated watchlistIds={watchlistIds} />
        )}

        {forYou && forYou.movies.length > 0 && (
          <MovieCarousel
            title="Recommended For You"
            movies={forYou.movies.map((r) => r.movie)}
            seeAllHref="/recommendations"
            isAuthenticated
            watchlistIds={watchlistIds}
          />
        )}

        <MovieCarousel title="Popular Movies" movies={popular.results} seeAllHref="/discover?sort=popular" isAuthenticated={!!session} watchlistIds={watchlistIds} />

        {hiddenGems && hiddenGems.movies.length > 0 && (
          <MovieCarousel title="Hidden Gems" movies={hiddenGems.movies.map((r) => r.movie)} isAuthenticated={!!session} watchlistIds={watchlistIds} />
        )}

        <MovieCarousel title="Recently Released" movies={nowPlaying.results} seeAllHref="/discover?sort=now_playing" isAuthenticated={!!session} watchlistIds={watchlistIds} />

        <MovieCarousel title="Top Rated" movies={topRated.results} seeAllHref="/discover?sort=top_rated" isAuthenticated={!!session} watchlistIds={watchlistIds} />

        {session && (
          <section className="mb-10">
            <h2 className="mb-3 text-lg font-semibold text-white sm:text-xl">Friend Activity</h2>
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
                  <Link href="/discover" className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-black hover:bg-accent-bright">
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
