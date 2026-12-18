import "server-only";
import type { AIProvider, ParsedIntent, RankableCandidate, RankedPick } from "./types";

const MODEL = "gpt-4o-mini";

async function callOpenAI(system: string, user: string): Promise<string | null> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: MODEL,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.choices?.[0]?.message?.content ?? null;
  } catch {
    return null;
  }
}

function safeParse<T>(text: string | null): T | null {
  if (!text) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

export class OpenAIProvider implements AIProvider {
  name = "openai" as const;

  async parseIntent(query: string): Promise<ParsedIntent | null> {
    const system =
      "Extract structured movie-search constraints from the user's request. " +
      'Respond with ONLY JSON: {"referenceTitles": string[], "genreNames": string[], "mood": string|null, ' +
      '"yearFrom": number|null, "yearTo": number|null, "minRating": number|null, ' +
      '"maxRuntime": number|null, "language": string|null, "keywords": string[], "summary": string}. ' +
      "referenceTitles must be real titles explicitly named by the user -- never invent one.";
    const parsed = safeParse<ParsedIntent>(await callOpenAI(system, query));
    if (!parsed) return null;
    return {
      referenceTitles: parsed.referenceTitles ?? [],
      genreNames: parsed.genreNames ?? [],
      mood: parsed.mood ?? null,
      yearFrom: parsed.yearFrom ?? null,
      yearTo: parsed.yearTo ?? null,
      minRating: parsed.minRating ?? null,
      maxRuntime: parsed.maxRuntime ?? null,
      language: parsed.language ?? null,
      keywords: parsed.keywords ?? [],
      summary: parsed.summary ?? query,
    };
  }

  async rankAndExplain(
    query: string,
    candidates: RankableCandidate[],
    limit: number
  ): Promise<RankedPick[] | null> {
    if (candidates.length === 0) return [];
    const system =
      "You rank REAL candidate movies (already verified to exist) for a user's request and explain each pick " +
      `in one grounded sentence. Return ONLY JSON: {"picks": [{"id": number, "reason": string}]} with up to ${limit} ` +
      "items, best first. Only use ids present in the candidate list -- never invent one.";
    const user = JSON.stringify({ query, candidates });
    const parsed = safeParse<{ picks: RankedPick[] }>(await callOpenAI(system, user));
    if (!parsed?.picks || !Array.isArray(parsed.picks)) return null;
    return parsed.picks.filter((p) => typeof p.id === "number" && typeof p.reason === "string");
  }
}
