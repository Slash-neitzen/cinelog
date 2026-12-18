export interface ParsedIntent {
  /** Free-text titles the user referenced, e.g. "like Interstellar" */
  referenceTitles: string[];
  genreNames: string[];
  mood: string | null;
  yearFrom: number | null;
  yearTo: number | null;
  minRating: number | null;
  maxRuntime: number | null;
  language: string | null;
  keywords: string[];
  summary: string;
}

export interface RankableCandidate {
  id: number;
  title: string;
  year: string;
  rating: number;
  genres: string[];
  overview: string;
}

export interface RankedPick {
  id: number;
  reason: string;
}

export interface AIProvider {
  name: "anthropic" | "openai" | "none";
  parseIntent(query: string): Promise<ParsedIntent | null>;
  rankAndExplain(query: string, candidates: RankableCandidate[], limit: number): Promise<RankedPick[] | null>;
}
