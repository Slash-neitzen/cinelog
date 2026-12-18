import type { DiscoverFilters } from "@/types/tmdb";

/**
 * Turns Discover page URL parameters into TMDB discover filters. Shared by
 * the Discover page (first page) and /api/discover ("Load more"), so both
 * always return the same list.
 */
export function discoverFiltersFromParams(get: (key: string) => string | null | undefined, page = 1): DiscoverFilters {
  const sort = get("sort") || "popular";
  const runtime = get("runtime");
  const genre = Number(get("genre"));
  const year = Number(get("year"));
  const rating = Number(get("rating"));
  const person = Number(get("person"));
  const today = new Date().toISOString().slice(0, 10);

  const filters: DiscoverFilters = {
    page,
    genreIds: genre > 0 ? [genre] : undefined,
    year: year > 1800 ? year : undefined,
    language: get("language") || undefined,
    minRating: rating > 0 ? rating : undefined,
    withPeople: person > 0 ? [person] : undefined,
    sortBy: "popularity.desc",
  };

  if (runtime === "short") filters.maxRuntime = 90;
  if (runtime === "medium") Object.assign(filters, { minRuntime: 90, maxRuntime: 150 });
  if (runtime === "long") filters.minRuntime = 150;

  switch (sort) {
    case "top_rated":
      // Without a vote floor, "top rated" is dominated by obscure films with
      // a handful of perfect scores.
      Object.assign(filters, { sortBy: "vote_average.desc", voteCountGte: 300 });
      break;
    case "newest":
      // Only films that are already out, newest first.
      Object.assign(filters, { sortBy: "primary_release_date.desc", releaseDateLte: today, voteCountGte: 5 });
      break;
    case "title":
      // A-Z by English title; the vote floor keeps out thousands of obscure
      // entries whose titles start with symbols or numbers.
      Object.assign(filters, { sortBy: "title.asc", voteCountGte: 200 });
      break;
  }

  // A person's filmography should include their smaller films too.
  if (filters.withPeople && !filters.voteCountGte) filters.voteCountGte = 0;

  return filters;
}
