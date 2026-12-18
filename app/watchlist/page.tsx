import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { WatchlistView, type WatchlistEntry } from "@/components/watchlist/watchlist-view";

export const metadata = { title: "Watchlist" };

export default async function WatchlistPage() {
  const session = await getSession();
  if (!session) redirect("/login?redirectTo=/watchlist");

  const supabase = createClient();
  const { data: watchlist } = await supabase.from("watchlists").select("id").eq("user_id", session.userId).eq("name", "My Watchlist").maybeSingle();

  let entries: WatchlistEntry[] = [];
  if (watchlist) {
    const { data: items } = await supabase
      .from("watchlist_items")
      .select("movie_id, added_at, watched, movies(*)")
      .eq("watchlist_id", watchlist.id)
      .order("added_at", { ascending: false });

    entries = (items ?? [])
      .map((item: any) => {
        const movie = Array.isArray(item.movies) ? item.movies[0] : item.movies;
        if (!movie) return null;
        return {
          movieId: item.movie_id,
          addedAt: item.added_at,
          watched: item.watched,
          title: movie.title,
          posterPath: movie.poster_path,
          releaseDate: movie.release_date,
          voteAverage: movie.vote_average,
          genres: (movie.genres ?? []).map((g: any) => g.name).filter(Boolean),
        } satisfies WatchlistEntry;
      })
      .filter((e): e is WatchlistEntry => e !== null);
  }

  return (
    <div>
      <h1 className="text-[28px] font-semibold leading-tight text-white sm:text-[32px]">Watchlist</h1>
      <p className="mt-1 text-sm text-muted">{entries.length} movie{entries.length === 1 ? "" : "s"}</p>
      <WatchlistView initialEntries={entries} />
    </div>
  );
}
