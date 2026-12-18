import Link from "next/link";
import Image from "next/image";
import { UserRound } from "lucide-react";
import { isTMDBConfigured } from "@/lib/tmdb/client";
import { getGenres } from "@/lib/tmdb/movies";
import { discoverMovies } from "@/lib/tmdb/discover";
import { discoverFiltersFromParams } from "@/lib/tmdb/discover-params";
import { searchMovies } from "@/lib/tmdb/search";
import { discoverTV, searchTV } from "@/lib/tmdb/tv";
import { getPopularPeople } from "@/lib/tmdb/people";
import { posterUrl, profileUrl, releaseYear } from "@/lib/tmdb/images";
import { getSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getUserWatchlistIds } from "@/lib/movies/watchlist-ids";
import { FilterBar } from "@/components/movie/filter-bar";
import { DiscoverResults } from "@/components/movie/discover-results";
import { SetupNotice } from "@/components/ui/setup-notice";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils/cn";
import { Film, Search, X } from "lucide-react";

export const metadata = { title: "Discover" };

const TABS = [
  { key: "movies", label: "Movies" },
  { key: "tv", label: "TV Shows" },
  { key: "people", label: "People" },
];

export default async function DiscoverPage({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  if (!isTMDBConfigured()) {
    return (
      <div className="mx-auto max-w-2xl py-16">
        <SetupNotice what="TMDB" />
      </div>
    );
  }

  const tab = TABS.some((t) => t.key === searchParams.type) ? searchParams.type! : "movies";
  const q = (searchParams.q ?? "").trim();
  const personName = searchParams.person ? searchParams.name ?? "this person" : null;
  const heading = q ? `Results for “${q}”` : personName ? `Movies with ${personName}` : "Discover";
  const session = await getSession().catch(() => null);
  const supabase = createClient();
  const watchlistIds = session ? await getUserWatchlistIds(supabase, session.userId) : new Set<number>();

  const genres = await getGenres();

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4">
        <form action="/discover" className="relative max-w-xl">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          {tab !== "movies" && <input type="hidden" name="type" value={tab} />}
          <input
            name="q"
            type="search"
            enterKeyHint="search"
            defaultValue={q}
            key={q}
            placeholder={tab === "people" ? "Search actors and directors" : tab === "tv" ? "Search TV shows" : "Search movies by title"}
            aria-label="Search"
            autoComplete="off"
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] py-3 pl-10 pr-4 text-sm text-white outline-none placeholder:text-muted-foreground focus:border-accent"
          />
        </form>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-[28px] font-semibold leading-tight text-white sm:text-[32px]">{heading}</h1>
          {(q || personName) && (
            <Link
              href={`/discover${tab !== "movies" ? `?type=${tab}` : ""}`}
              className="flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-muted hover:bg-surface-card hover:text-white"
            >
              <X className="h-4 w-4" /> Clear
            </Link>
          )}
        </div>
        <div className="scrollbar-none -mx-4 flex gap-1 overflow-x-auto border-b border-surface-border px-4 sm:mx-0 sm:px-0">
          {TABS.map((t) => (
            <Link
              key={t.key}
              href={`/discover?type=${t.key}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
              className={cn(
                "whitespace-nowrap px-4 py-2 text-sm font-medium",
                tab === t.key ? "border-b-2 border-accent text-white" : "text-muted hover:text-white"
              )}
            >
              {t.label}
            </Link>
          ))}
        </div>
        {tab === "movies" && !q && !personName && <FilterBar genres={genres} />}
      </div>

      {tab === "movies" && <MoviesTab searchParams={searchParams} isAuthenticated={!!session} watchlistIds={watchlistIds} />}
      {tab === "tv" && <TVTab q={q} />}
      {tab === "people" && <PeopleTab q={q} />}
    </div>
  );
}

async function MoviesTab({
  searchParams,
  isAuthenticated,
  watchlistIds,
}: {
  searchParams: Record<string, string | undefined>;
  isAuthenticated: boolean;
  watchlistIds: Set<number>;
}) {
  const q = (searchParams.q ?? "").trim();
  const data = q
    ? await searchMovies(q, 1)
    : await discoverMovies(discoverFiltersFromParams((k) => searchParams[k]));

  return (
    <DiscoverResults
      // Re-mount when the search or filters change so the grid shows the new
      // results instead of keeping the previous ones.
      key={JSON.stringify(searchParams)}
      initialResults={data.results}
      initialTotalPages={Math.min(data.total_pages, 500)}
      isAuthenticated={isAuthenticated}
      watchlistIds={Array.from(watchlistIds)}
    />
  );
}

async function TVTab({ q }: { q: string }) {
  const data = q ? await searchTV(q) : await discoverTV();
  if (data.results.length === 0) {
    return <EmptyState icon={Film} title="No TV shows found" description="Try a different search or check back soon." />;
  }
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {data.results.map((show) => (
        <a
          key={show.id}
          href={`https://www.themoviedb.org/tv/${show.id}`}
          target="_blank"
          rel="noreferrer"
          className="group block"
          title="Opens on TMDB -- TV show pages aren't tracked in CineLog yet"
        >
          <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl bg-surface-card ring-1 ring-surface-border transition group-hover:ring-white/30">
            {posterUrl(show.poster_path) ? (
              <Image src={posterUrl(show.poster_path)!} alt={show.name} fill className="object-cover transition group-hover:scale-105" sizes="16vw" />
            ) : (
              <Film className="m-auto h-8 w-8 text-muted" />
            )}
          </div>
          <p className="mt-2 line-clamp-1 text-sm text-white">{show.name}</p>
          <p className="text-xs text-muted">{releaseYear(show.first_air_date)}</p>
        </a>
      ))}
    </div>
  );
}

async function PeopleTab({ q }: { q: string }) {
  const { searchPeople } = await import("@/lib/tmdb/search");
  const data = q ? await searchPeople(q) : await getPopularPeople();
  if (data.results.length === 0) {
    return <EmptyState icon={UserRound} title="No people found" description="Try a different search term." />;
  }
  return (
    <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
      {data.results.map((person) => (
        <Link
          key={person.id}
          href={`/discover?person=${person.id}&name=${encodeURIComponent(person.name)}`}
          className="group text-center"
        >
          <div className="relative mx-auto h-20 w-20 overflow-hidden rounded-full bg-surface-card ring-1 ring-surface-border transition group-hover:ring-white/40">
            {profileUrl(person.profile_path) ? (
              <Image src={profileUrl(person.profile_path)!} alt={person.name} fill sizes="80px" className="object-cover" />
            ) : (
              <UserRound className="m-auto h-8 w-8 text-muted" />
            )}
          </div>
          <p className="mt-2 line-clamp-1 text-xs font-medium text-white">{person.name}</p>
          <p className="line-clamp-1 text-[11px] text-muted">{person.known_for_department}</p>
        </Link>
      ))}
    </div>
  );
}
