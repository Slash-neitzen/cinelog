import "server-only";
import { tmdbFetch } from "@/lib/tmdb/client";
import { discoverMovies } from "@/lib/tmdb/discover";
import type { TMDBMovieSummary, TMDBPaginatedResponse, TMDBPersonSummary } from "@/types/tmdb";
import type { Chart } from "./charts";
import directorIds from "./director-ids.json";

export const PAGE_SIZE = 50;
const TMDB_PAGE = 20;
const DAY = 86_400;

export interface ChartPage {
  movies: TMDBMovieSummary[];
  /** Rank of the first film on this page, starting at 1. */
  startRank: number;
  total: number;
  pages: number;
}

/** One page (50 films) of a chart, fetching only the TMDB pages it needs. */
export async function fetchChartPage(chart: Chart, page: number): Promise<ChartPage> {
  const start = (page - 1) * PAGE_SIZE;
  const source = chart.source;

  if (source.kind === "directors") {
    const all = (await directorFilms(source.directors, source.minVotes)).slice(0, chart.limit);
    return pageOf(all.slice(start, start + PAGE_SIZE), start, all.length);
  }

  let fetchPage: (p: number) => Promise<TMDBPaginatedResponse<TMDBMovieSummary>>;
  if (source.kind === "trending") {
    fetchPage = (p) => tmdbFetch<TMDBPaginatedResponse<TMDBMovieSummary>>("/trending/movie/week", { page: p }, 3600);
  } else {
    const keywordIds = [...(source.filters.keywordIds ?? []), ...(await resolveKeywords(source.keywordNames ?? []))];
    if (source.keywordNames?.length && keywordIds.length === 0) return pageOf([], start, 0);
    const filters = { ...source.filters, keywordIds: keywordIds.length ? keywordIds : undefined };
    fetchPage = (p) => discoverMovies({ ...filters, page: p });
  }

  const end = Math.min(start + PAGE_SIZE, chart.limit);
  const firstTmdb = Math.floor(start / TMDB_PAGE) + 1;
  const lastTmdb = Math.floor((end - 1) / TMDB_PAGE) + 1;
  const responses = await Promise.all(
    Array.from({ length: Math.max(0, lastTmdb - firstTmdb + 1) }, (_, i) => fetchPage(firstTmdb + i).catch(() => null))
  );
  const first = responses.find(Boolean);
  // TMDB unreachable: fail loudly so the error page (which isn't cached) shows, not a cached empty chart.
  if (!first && responses.length) throw new Error("TMDB didn't respond");
  const total = Math.min(chart.limit, first?.total_results ?? 0);

  // De-duplicate across TMDB pages (results can shift slightly between requests).
  const seen = new Set<number>();
  const pooled = responses.flatMap((r) => r?.results ?? []).filter((m) => !m.adult && !seen.has(m.id) && seen.add(m.id));
  const offset = start - (firstTmdb - 1) * TMDB_PAGE;
  return pageOf(pooled.slice(offset, offset + (end - start)), start, total);
}

function pageOf(movies: TMDBMovieSummary[], start: number, total: number): ChartPage {
  return { movies, startRank: start + 1, total, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

async function resolveKeywords(names: string[]): Promise<number[]> {
  const ids = await Promise.all(
    names.map(async (name) => {
      const res = await tmdbFetch<{ results: { id: number; name: string }[] }>("/search/keyword", { query: name }, DAY).catch(() => null);
      return res?.results.find((k) => k.name.toLowerCase() === name.toLowerCase())?.id ?? null;
    })
  );
  return ids.filter((id): id is number => id !== null);
}

const normalize = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");

interface Credit extends TMDBMovieSummary {
  job: string;
}

/** Every film the listed people directed, best-rated first, each film once. */
async function directorFilms(names: string[], minVotes: number): Promise<TMDBMovieSummary[]> {
  const films = new Map<number, TMDBMovieSummary>();
  // Batches keep this polite to TMDB; each filmography is cached for a day.
  for (let i = 0; i < names.length; i += 16) {
    const batch = await Promise.all(names.slice(i, i + 16).map((name) => filmsDirectedBy(name)));
    for (const list of batch) for (const m of list) films.set(m.id, m);
  }
  return Array.from(films.values())
    .filter((m) => !m.adult && m.vote_count >= minVotes && m.release_date)
    .sort((a, b) => b.vote_average - a.vote_average || b.vote_count - a.vote_count);
}

const KNOWN_IDS = directorIds as Record<string, number>;

async function filmsDirectedBy(name: string): Promise<TMDBMovieSummary[]> {
  const id = KNOWN_IDS[name] ?? (await findDirectorId(name));
  if (!id) return [];
  const credits = await tmdbFetch<{ crew: Credit[] }>(`/person/${id}/movie_credits`, {}, DAY).catch(() => null);
  return (credits?.crew ?? []).filter((c) => c.job === "Director").map(({ job: _job, ...movie }) => movie);
}

/** For names added to directors.ts but not yet in director-ids.json. */
async function findDirectorId(name: string): Promise<number | null> {
  const found = await tmdbFetch<TMDBPaginatedResponse<TMDBPersonSummary>>("/search/person", { query: name, include_adult: false }, DAY).catch(() => null);
  const people = found?.results ?? [];
  const wanted = normalize(name);
  const person =
    people.find((p) => normalize(p.name) === wanted && p.known_for_department === "Directing") ??
    people.find((p) => normalize(p.name) === wanted);
  return person?.id ?? null;
}
