import "server-only";
import type { AIProvider, ParsedIntent, RankableCandidate, RankedPick } from "./types";

const GENRE_WORDS: Record<string, string> = {
  action: "Action",
  adventure: "Adventure",
  animated: "Animation",
  animation: "Animation",
  comedy: "Comedy",
  funny: "Comedy",
  crime: "Crime",
  documentary: "Documentary",
  drama: "Drama",
  family: "Family",
  fantasy: "Fantasy",
  history: "History",
  historical: "History",
  horror: "Horror",
  scary: "Horror",
  music: "Music",
  musical: "Music",
  mystery: "Mystery",
  romance: "Romance",
  romantic: "Romance",
  "sci-fi": "Science Fiction",
  scifi: "Science Fiction",
  "science fiction": "Science Fiction",
  thriller: "Thriller",
  war: "War",
  western: "Western",
};

/** Mood words and the genres they point to when no genre is named. */
const MOODS: { words: string[]; mood: string; genres: string[] }[] = [
  { words: ["sad", "cry", "tearjerker", "tear-jerker", "heartbreaking", "emotional"], mood: "sad", genres: ["Drama"] },
  { words: ["happy", "feel-good", "feel good", "uplifting", "cheerful", "wholesome"], mood: "happy", genres: ["Comedy"] },
  { words: ["relaxed", "relaxing", "chill", "cozy", "cosy", "light"], mood: "relaxed", genres: ["Comedy", "Family"] },
  { words: ["excited", "exciting", "thrilling", "adrenaline", "edge of my seat"], mood: "excited", genres: ["Action"] },
  { words: ["thoughtful", "deep", "philosophical", "makes me think"], mood: "thoughtful", genres: ["Drama"] },
  { words: ["scary", "spooky", "creepy", "terrifying"], mood: "scary", genres: ["Horror"] },
  { words: ["mind-bending", "mind bending", "trippy", "twisty"], mood: "mind-bending", genres: ["Science Fiction", "Mystery"] },
];

/** Whole-word match, so "war" doesn't match "award" and "action" doesn't match "satisfaction". */
const hasWord = (text: string, word: string) => new RegExp(`(^|[^a-z])${word.replace(/[-]/g, "[- ]?")}($|[^a-z])`).test(text);

/**
 * Rule-based intent parser and ranker used when no AI provider is
 * configured (AI_PROVIDER=none, or a key is missing). It never invents
 * movies -- it only extracts structured constraints from the query text,
 * and ranks whatever real TMDB candidates the caller already retrieved.
 */
export class FallbackProvider implements AIProvider {
  name = "none" as const;

  async parseIntent(query: string): Promise<ParsedIntent | null> {
    const lower = query.toLowerCase();

    const genreNames = Object.entries(GENRE_WORDS)
      .filter(([word]) => hasWord(lower, word))
      .map(([, genre]) => genre)
      .filter((v, i, arr) => arr.indexOf(v) === i);

    const moodEntry = MOODS.find((m) => m.words.some((w) => hasWord(lower, w)));
    const mood = moodEntry?.mood ?? null;
    if (moodEntry && genreNames.length === 0) genreNames.push(...moodEntry.genres);

    const referenceTitles: string[] = [];
    // "movies like X", "similar to X", "if I liked X", "same vibe as X", "in the style of X".
    // Uses the original text so titles keep their capitals and punctuation.
    const refMatch = query.match(
      /(?:\blike|similar to|same (?:vibe|feel|style) as|style of|in the vein of|if i (?:liked|loved|enjoyed)|fans? of|reminds? me of)\s+["“]?(.{2,80}?)["”]?\s*(?:[.,!?;]|$|\s+but\b|\s+and\b|\s+with\b|\s+from\b|\s+that\b|\s+in the\b)/i
    );
    if (refMatch?.[1] && !/^(that|this|it|those|these|them)( (movie|film|one|show)s?)?$/i.test(refMatch[1].trim())) referenceTitles.push(refMatch[1].trim());

    // "1990s", or the short forms "the 80s", "'90s", "00s".
    const shortDecade = lower.match(/(?:^|[\s'’])([0-9])0s\b/);
    const decadeMatch = lower.match(/(19|20)(\d)0s/) ?? (shortDecade ? (["", Number(shortDecade[1]) >= 3 ? "19" : "20", shortDecade[1]] as unknown as RegExpMatchArray) : null);
    let yearFrom: number | null = null;
    let yearTo: number | null = null;
    if (decadeMatch) {
      const decade = Number(`${decadeMatch[1]}${decadeMatch[2]}0`);
      yearFrom = decade;
      yearTo = decade + 9;
    }
    const yearMatch = lower.match(/(19|20)\d{2}/);
    if (yearMatch && !decadeMatch) {
      const y = Number(yearMatch[0]);
      yearFrom = y;
      yearTo = y;
    }

    // "new", "recent", "latest": the last couple of years.
    if (!yearFrom && /\b(new|newer|recent|latest|this year|just released)\b/.test(lower)) {
      yearFrom = new Date().getFullYear() - 1;
      yearTo = new Date().getFullYear();
    }

    const minRating = /highly rated|critically acclaimed|best/.test(lower) ? 7.5 : null;
    const maxRuntime = /short|quick watch|under 90|under two hours/.test(lower)
      ? /under 90/.test(lower)
        ? 90
        : 120
      : null;

    const languageMap: Record<string, string> = {
      korean: "ko",
      japanese: "ja",
      french: "fr",
      spanish: "es",
      hindi: "hi",
      italian: "it",
    };
    const language = Object.entries(languageMap).find(([word]) => hasWord(lower, word))?.[1] ?? null;

    return {
      referenceTitles,
      genreNames,
      mood,
      yearFrom,
      yearTo,
      minRating,
      maxRuntime,
      language,
      keywords: [],
      summary: query.trim(),
    };
  }

  async rankAndExplain(
    query: string,
    candidates: RankableCandidate[],
    limit: number
  ): Promise<RankedPick[] | null> {
    const sorted = [...candidates].sort((a, b) => b.rating - a.rating).slice(0, limit);
    return sorted.map((c) => ({
      id: c.id,
      reason: buildTemplateReason(c),
    }));
  }
}

function buildTemplateReason(c: RankableCandidate): string {
  const genres = c.genres.slice(0, 2).join(" and ");
  const praise = c.rating >= 7.8 ? "Widely loved" : c.rating >= 7 ? "Well reviewed" : c.rating >= 6 ? "Liked by many viewers" : "A cult pick";
  return genres ? `${praise} ${genres.toLowerCase()} from ${c.year}.` : `${praise}, released in ${c.year}.`;
}
