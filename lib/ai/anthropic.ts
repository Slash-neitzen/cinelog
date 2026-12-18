import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { AIProvider, ParsedIntent, RankableCandidate, RankedPick } from "./types";

// Override with ANTHROPIC_MODEL (for example claude-sonnet-5-5 or claude-haiku-5-5) to trade quality for cost.
const MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-5-5";
// Models that accept server-side refusal fallbacks with the "default" routing.
const FALLBACK_MODELS = new Set(["claude-fable-5-2", "claude-fable-5-1", "claude-opus-5-5", "claude-opus-5", "claude-sonnet-5-5"]);

let client: Anthropic | null = null;
function getClient(): Anthropic | null {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  client ??= new Anthropic();
  return client;
}

/** One short, low-effort call. Returns the reply text, or null on any failure so the rule-based fallback takes over. */
async function callClaude(system: string, user: string): Promise<string | null> {
  const anthropic = getClient();
  if (!anthropic) return null;
  try {
    const useFallbacks = FALLBACK_MODELS.has(MODEL);
    const response = await anthropic.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      // Extraction and short explanations: low effort keeps replies quick.
      output_config: { effort: "low" },
      system,
      messages: [{ role: "user", content: user }],
      ...(useFallbacks ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
    });
    if (response.stop_reason === "refusal") return null;
    // Thinking blocks may come first; read only the text.
    const text = response.content
      .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
      .map((b) => b.text)
      .join("");
    return text || null;
  } catch (err) {
    if (err instanceof Anthropic.APIError) console.error(`Anthropic API error ${err.status}: ${err.message}`);
    return null;
  }
}

function extractJson<T>(text: string | null): T | null {
  if (!text) return null;
  const match = text.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
  if (!match) return null;
  try {
    return JSON.parse(match[0]) as T;
  } catch {
    return null;
  }
}

export class AnthropicProvider implements AIProvider {
  name = "anthropic" as const;

  async parseIntent(query: string): Promise<ParsedIntent | null> {
    const system =
      "You extract structured movie-search constraints from a user's request. " +
      "Respond with ONLY a compact JSON object, no prose, matching this shape: " +
      '{"referenceTitles": string[], "genreNames": string[], "mood": string|null, ' +
      '"yearFrom": number|null, "yearTo": number|null, "minRating": number|null, ' +
      '"maxRuntime": number|null, "language": string|null, "keywords": string[], "summary": string}. ' +
      "referenceTitles are real movie titles the user explicitly mentioned (e.g. \"like Interstellar\" -> [\"Interstellar\"]). " +
      "Never invent titles that were not in the user's text. genreNames must use TMDB genre names " +
      "(Action, Adventure, Animation, Comedy, Crime, Documentary, Drama, Family, Fantasy, History, Horror, " +
      "Music, Mystery, Romance, Science Fiction, Thriller, War, Western).";
    const raw = await callClaude(system, query);
    const parsed = extractJson<ParsedIntent>(raw);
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
      "You are a movie recommendation assistant. You will be given a user's request and a JSON list of " +
      "REAL candidate movies (already verified to exist) with their TMDB id, title, year, rating, genres, " +
      "and overview. Select the best matches for the user's request and write a one-sentence, specific " +
      `reason for each, grounded only in the fields given. Return ONLY a JSON array of up to ${limit} objects: ` +
      '[{"id": number, "reason": string}, ...], ordered best-first. ' +
      "You MUST only use ids that appear in the candidate list -- never invent an id or a movie not listed.";
    const user = JSON.stringify({ query, candidates });
    const raw = await callClaude(system, user);
    const parsed = extractJson<RankedPick[]>(raw);
    if (!parsed || !Array.isArray(parsed)) return null;
    return parsed.filter((p) => typeof p.id === "number" && typeof p.reason === "string");
  }
}
