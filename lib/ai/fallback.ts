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

const MOOD_WORDS = [
  "happy",
  "sad",
  "excited",
  "relaxed",
  "thoughtful",
  "scary",
  "romantic",
  "mind-bending",
  "mind bending",
];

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
      .filter(([word]) => lower.includes(word))
      .map(([, genre]) => genre)
      .filter((v, i, arr) => arr.indexOf(v) === i);

    const mood = MOOD_WORDS.find((m) => lower.includes(m)) ?? null;

    const referenceTitles: string[] = [];
    // "movies like X", "similar to X", "if I liked X", "same vibe as X", "in the style of X".
    // Uses the original text so titles keep their capitals and punctuation.
    const refMatch = query.match(
      /(?:\blike|similar to|same (?:vibe|feel|style) as|style of|in the vein of|if i (?:liked|loved|enjoyed)|fans? of|reminds? me of)\s+["“]?(.{2,80}?)["”]?\s*(?:[.,!?;]|$|\s+but\b|\s+and\b|\s+with\b|\s+from\b|\s+that\b|\s+in the\b)/i
    );
    if (refMatch?.[1] && !/^(that|this|it|those|these|them)( (movie|film|one|show)s?)?$/i.test(refMatch[1].trim())) referenceTitles.push(refMatch[1].trim());

    const decadeMatch = lower.match(/(19|20)(\d)0s/);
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
    const language = Object.entries(languageMap).find(([word]) => lower.includes(word))?.[1] ?? null;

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
