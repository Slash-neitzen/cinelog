import type { DiscoverFilters } from "@/types/tmdb";
import { BLACK_DIRECTORS, QUEER_DIRECTORS, WOMEN_DIRECTORS } from "./directors";

/**
 * Every browsable chart: the browse menu, the chart pages and the browse index all read from here.
 * Charts are ranked from live TMDB data; no rankings are invented.
 */
export type ChartSource =
  | { kind: "discover"; filters: DiscoverFilters; keywordNames?: string[] }
  | { kind: "trending" }
  | { kind: "directors"; directors: string[]; minVotes: number };

export interface Chart {
  slug: string;
  title: string;
  description: string;
  limit: number;
  source: ChartSource;
  /** Shown under the title, e.g. how a hand-picked list was made. */
  note?: string;
}

export const GENRES: Record<number, string> = {
  28: "Action", 12: "Adventure", 16: "Animation", 35: "Comedy", 80: "Crime", 99: "Documentary", 18: "Drama",
  10751: "Family", 14: "Fantasy", 36: "History", 27: "Horror", 10402: "Music", 9648: "Mystery", 10749: "Romance",
  878: "Science Fiction", 53: "Thriller", 10752: "War", 37: "Western",
};

export const LANGUAGES: Record<string, string> = {
  en: "English", ko: "Korean", ja: "Japanese", fr: "French", es: "Spanish", hi: "Hindi", it: "Italian", de: "German",
  zh: "Mandarin", cn: "Cantonese", ta: "Tamil", te: "Telugu", ml: "Malayalam", pt: "Portuguese", sv: "Swedish",
  da: "Danish", fa: "Persian", tr: "Turkish", ru: "Russian", th: "Thai",
};

export const COUNTRIES: Record<string, string> = {
  US: "United States", GB: "United Kingdom", IN: "India", KR: "South Korea", JP: "Japan", FR: "France", IT: "Italy",
  DE: "Germany", ES: "Spain", MX: "Mexico", BR: "Brazil", CA: "Canada", AU: "Australia", HK: "Hong Kong", CN: "China",
  IR: "Iran", SE: "Sweden", DK: "Denmark", NG: "Nigeria", AR: "Argentina",
};

/** Not feature films: stand-up and concert recordings. */
const NOT_NARRATIVE_KEYWORDS = [9716, 156205];

const top = (filters: DiscoverFilters): ChartSource => ({ kind: "discover", filters: { sortBy: "vote_average.desc", ...filters } });

const FIXED: Chart[] = [
  // Featured lists
  { slug: "top-500-narrative", title: "Top 500 narrative features", limit: 500, description: "The highest-rated feature films, leaving out documentaries, shorts, TV movies and recorded performances.",
    source: top({ voteCountGte: 1500, minRuntime: 60, withoutGenreIds: [99, 10770], withoutKeywordIds: NOT_NARRATIVE_KEYWORDS }) },
  { slug: "most-fans", title: "Top 25 films with the most fans", limit: 25, description: "The films the most people have rated on TMDB.",
    source: { kind: "discover", filters: { sortBy: "vote_count.desc", voteCountGte: 1000 } } },
  { slug: "women-directors", title: "Top 250 films by women directors", limit: 250, description: "The highest-rated films directed by women.",
    note: "Hand-picked list of directors, ranked by TMDB rating. TMDB doesn't record this, so the list isn't exhaustive.",
    source: { kind: "directors", directors: WOMEN_DIRECTORS, minVotes: 300 } },
  { slug: "black-directors", title: "Top 250 films by Black directors", limit: 250, description: "The highest-rated films by Black filmmakers.",
    note: "Hand-picked list of directors, ranked by TMDB rating. TMDB doesn't record this, so the list isn't exhaustive.",
    source: { kind: "directors", directors: BLACK_DIRECTORS, minVotes: 150 } },
  { slug: "queer-directors", title: "Top 250 films by queer directors", limit: 250, description: "The highest-rated films by openly LGBTQ+ filmmakers.",
    note: "Hand-picked list of openly LGBTQ+ directors, ranked by TMDB rating. TMDB doesn't record this, so the list isn't exhaustive.",
    source: { kind: "directors", directors: QUEER_DIRECTORS, minVotes: 200 } },
  { slug: "comedy-specials", title: "Top 100 comedy specials", limit: 100, description: "The best-rated recorded stand-up shows.",
    source: top({ keywordIds: [9716], voteCountGte: 40 }) },
  { slug: "concert-films", title: "Top 100 concert films", limit: 100, description: "The best-rated concert and live performance films.",
    source: top({ keywordIds: [156205, 6029], matchAnyKeyword: true, genreIds: [10402], voteCountGte: 30 }) },
  { slug: "short-films", title: "Top 250 short films", limit: 250, description: "The best-rated films under 40 minutes.",
    source: top({ maxRuntime: 40, minRuntime: 1, voteCountGte: 80 }) },

  // Best by genre
  { slug: "best-action", title: "Top 250 action films", limit: 250, description: "The highest-rated action films.", source: top({ genreIds: [28], voteCountGte: 1000 }) },
  { slug: "best-animation", title: "Top 250 animated films", limit: 250, description: "The highest-rated animated films.", source: top({ genreIds: [16], voteCountGte: 500 }) },
  { slug: "best-biographical", title: "Top 250 biographical films", limit: 250, description: "The highest-rated films about real lives.", source: top({ keywordIds: [5565], voteCountGte: 300 }) },
  { slug: "best-crime", title: "Top 250 crime films", limit: 250, description: "The highest-rated crime films.", source: top({ genreIds: [80], voteCountGte: 1000 }) },
  { slug: "best-documentary", title: "Top 250 documentary films", limit: 250, description: "The highest-rated documentaries.", source: top({ genreIds: [99], voteCountGte: 150, withoutKeywordIds: NOT_NARRATIVE_KEYWORDS }) },
  { slug: "best-horror", title: "Top 250 horror films", limit: 250, description: "The highest-rated horror films.", source: top({ genreIds: [27], voteCountGte: 500 }) },
  { slug: "best-sports", title: "Top 100 sports films", limit: 100, description: "The highest-rated sports films.", source: top({ keywordIds: [6075], voteCountGte: 300 }) },
  { slug: "best-mystery", title: "Top 250 mystery films", limit: 250, description: "The highest-rated mysteries.", source: top({ genreIds: [9648], voteCountGte: 500 }) },
  { slug: "best-war", title: "Top 250 war films", limit: 250, description: "The highest-rated war films.", source: top({ genreIds: [10752], voteCountGte: 300 }) },
  { slug: "best-western", title: "Top 100 western films", limit: 100, description: "The highest-rated westerns.", source: top({ genreIds: [37], voteCountGte: 200 }) },
  { slug: "best-science-fiction", title: "Top 250 science fiction films", limit: 250, description: "The highest-rated science fiction films.", source: top({ genreIds: [878], voteCountGte: 1000 }) },
  { slug: "best-musical", title: "Top 250 musical films", limit: 250, description: "The highest-rated musicals.", source: top({ keywordIds: [4344], voteCountGte: 150 }) },
  { slug: "best-film-noir", title: "Top 100 film noir films", limit: 100, description: "The highest-rated films noir.",
    source: { kind: "discover", filters: { sortBy: "vote_average.desc", voteCountGte: 100 }, keywordNames: ["film noir"] } },
];

const DECADE_VOTES: Record<number, number> = {
  2020: 800, 2010: 1500, 2000: 1500, 1990: 1200, 1980: 800, 1970: 500, 1960: 300, 1950: 200, 1940: 150, 1930: 80, 1920: 40, 1910: 15, 1900: 5,
};
export const DECADES = Object.keys(DECADE_VOTES).map(Number).sort((a, b) => b - a);

function isoDate(d: Date) {
  return d.toISOString().slice(0, 10);
}
function daysFromNow(days: number) {
  return isoDate(new Date(Date.now() + days * 86_400_000));
}

/** Charts whose slug carries a value (a year, genre, language, country or decade) or depends on today's date. */
function dynamicChart(slug: string): Chart | null {
  const year = new Date().getFullYear();
  const today = isoDate(new Date());

  switch (slug) {
    case "popular-week":
      return { slug, title: "Most popular this week", limit: 250, description: "What people are watching and talking about right now.", source: { kind: "trending" } };
    case "popular-year":
      return { slug, title: `Most popular films of ${year}`, limit: 250, description: `The most popular films released in ${year}.`, source: { kind: "discover", filters: { year, voteCountGte: 20 } } };
    case "popular-all-time":
      return { slug, title: "Most popular of all time", limit: 250, description: "The films the most people have rated.", source: { kind: "discover", filters: { sortBy: "vote_count.desc", voteCountGte: 1000 } } };
    case "rated-all-time":
      return { slug, title: "Highest rated of all time", limit: 250, description: "The best-rated films with a large number of ratings.", source: top({ voteCountGte: 3000 }) };
    case "rated-year":
      return { slug, title: `Highest rated films of ${year}`, limit: 100, description: `The best-rated films released in ${year}.`, source: top({ year, voteCountGte: 150 }) };
    case "rated-decade":
      return { slug, title: "Highest rated of the last 10 years", limit: 250, description: `The best-rated films released since ${year - 10}.`, source: top({ yearFrom: year - 10, voteCountGte: 1000 }) };
    case "anticipated-soon":
      return { slug, title: "Most anticipated: next 30 days", limit: 100, description: "The most talked-about films coming out in the next month.",
        source: { kind: "discover", filters: { releaseDateGte: daysFromNow(1), releaseDateLte: daysFromNow(30), voteCountGte: 0 } } };
    case "anticipated-year":
      return { slug, title: "Most anticipated: coming soon", limit: 250, description: "The most talked-about upcoming films.",
        source: { kind: "discover", filters: { releaseDateGte: daysFromNow(1), releaseDateLte: daysFromNow(400), voteCountGte: 0 } } };
    case "now-playing":
      return { slug, title: "In cinemas now", limit: 100, description: "Films released in the last six weeks.",
        source: { kind: "discover", filters: { releaseDateGte: daysFromNow(-42), releaseDateLte: today, voteCountGte: 10 } } };
  }

  let m = slug.match(/^year-(\d{4})$/);
  if (m) {
    const y = Number(m[1]);
    if (y < 1874 || y > year + 2) return null;
    return { slug, title: `Films of ${y}`, limit: 250, description: `The most popular films released in ${y}.`, source: { kind: "discover", filters: { year: y, voteCountGte: y > year - 1 ? 0 : 10 } } };
  }
  m = slug.match(/^decade-(\d{4})s$/);
  if (m) {
    const d = Number(m[1]);
    if (!(d in DECADE_VOTES)) return null;
    return { slug, title: `Top 250 films of the ${d}s`, limit: 250, description: `The highest-rated films released from ${d} to ${d + 9}.`,
      source: top({ yearFrom: d, yearTo: d + 9, voteCountGte: DECADE_VOTES[d], releaseDateLte: d === 2020 ? today : undefined }) };
  }
  m = slug.match(/^genre-(\d+)$/);
  if (m && GENRES[Number(m[1])]) {
    const name = GENRES[Number(m[1])];
    return { slug, title: `${name} films`, limit: 250, description: `Popular ${name.toLowerCase()} films.`, source: { kind: "discover", filters: { genreIds: [Number(m[1])], voteCountGte: 100 } } };
  }
  m = slug.match(/^language-([a-z]{2})$/);
  if (m && LANGUAGES[m[1]]) {
    return { slug, title: `${LANGUAGES[m[1]]}-language films`, limit: 250, description: `Popular films in ${LANGUAGES[m[1]]}.`, source: { kind: "discover", filters: { language: m[1], voteCountGte: 50 } } };
  }
  m = slug.match(/^country-([A-Z]{2})$/);
  if (m && COUNTRIES[m[1]]) {
    return { slug, title: `Films from ${COUNTRIES[m[1]]}`, limit: 250, description: `Popular films made in ${COUNTRIES[m[1]]}.`, source: { kind: "discover", filters: { originCountry: m[1], voteCountGte: 50 } } };
  }
  return null;
}

export function getChart(slug: string): Chart | null {
  return FIXED.find((c) => c.slug === slug) ?? dynamicChart(slug);
}

/* ---------- Browse menu ---------- */

export interface MenuLink {
  label: string;
  href: string;
}
export interface MenuGroup {
  label: string;
  /** Present for a single link with no submenu. */
  href?: string;
  sections?: { heading?: string; links: MenuLink[] }[];
}

const chart = (slug: string) => `/browse/${slug}`;
const fixedLinks = (slugs: string[]) => slugs.map((s) => ({ label: getChart(s)!.title, href: chart(s) }));

export function browseMenu(): MenuGroup[] {
  const year = new Date().getFullYear();
  return [
    {
      label: "Release date",
      sections: [
        { links: [{ label: "In cinemas now", href: chart("now-playing") }, { label: "Coming soon", href: chart("anticipated-year") }] },
        { heading: "By year", links: Array.from({ length: 8 }, (_, i) => ({ label: String(year - i), href: chart(`year-${year - i}`) })) },
      ],
    },
    { label: "Genre", sections: [{ links: Object.entries(GENRES).map(([id, name]) => ({ label: name, href: chart(`genre-${id}`) })) }] },
    {
      label: "Country or language",
      sections: [
        { heading: "Language", links: Object.entries(LANGUAGES).slice(0, 12).map(([code, name]) => ({ label: name, href: chart(`language-${code}`) })) },
        { heading: "Country", links: Object.entries(COUNTRIES).slice(0, 12).map(([code, name]) => ({ label: name, href: chart(`country-${code}`) })) },
      ],
    },
    {
      label: "Most popular",
      sections: [{ links: [{ label: "This week", href: chart("popular-week") }, { label: `This year`, href: chart("popular-year") }, { label: "All time", href: chart("popular-all-time") }] }],
    },
    {
      label: "Highest rated",
      sections: [{ links: [{ label: "All time", href: chart("rated-all-time") }, { label: "This year", href: chart("rated-year") }, { label: "Last 10 years", href: chart("rated-decade") }] }],
    },
    {
      label: "Most anticipated",
      sections: [{ links: [{ label: "Next 30 days", href: chart("anticipated-soon") }, { label: "Coming soon", href: chart("anticipated-year") }] }],
    },
    { label: "Top 500 narrative features", href: chart("top-500-narrative") },
    {
      label: "Featured lists",
      sections: [{ links: fixedLinks(["most-fans", "women-directors", "black-directors", "queer-directors", "comedy-specials", "concert-films", "short-films"]) }],
    },
    {
      label: "Best by genre",
      sections: [
        {
          links: fixedLinks([
            "best-action", "best-animation", "best-biographical", "best-crime", "best-documentary", "best-horror", "best-sports",
            "best-mystery", "best-war", "best-western", "best-science-fiction", "best-musical", "best-film-noir",
          ]),
        },
      ],
    },
    { label: "Best by decade", sections: [{ links: DECADES.map((d) => ({ label: `Top 250 films of the ${d}s`, href: chart(`decade-${d}s`) })) }] },
  ];
}
