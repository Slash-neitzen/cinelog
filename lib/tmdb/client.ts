import "server-only";
import { realEnv } from "@/lib/env";

const TMDB_BASE = "https://api.themoviedb.org/3";

export class TMDBError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "TMDBError";
    this.status = status;
  }
}

function getAuthHeaders(): HeadersInit {
  const token = realEnv(process.env.TMDB_ACCESS_TOKEN);
  if (token) {
    return { Authorization: `Bearer ${token}`, accept: "application/json" };
  }
  return { accept: "application/json" };
}

/**
 * Low-level TMDB fetch wrapper.
 * - Prefers the v4 read access token (Bearer auth); falls back to the v3
 *   api_key query param.
 * - Uses Next.js's fetch cache with a sensible default revalidate window so
 *   we don't hammer TMDB on every render, while still serving live data.
 * - Never runs on the client: TMDB credentials must stay server-side.
 */
export async function tmdbFetch<T>(
  path: string,
  params: Record<string, string | number | boolean | undefined> = {},
  revalidateSeconds = 3600
): Promise<T> {
  const apiKey = realEnv(process.env.TMDB_API_KEY);
  const accessToken = realEnv(process.env.TMDB_ACCESS_TOKEN);
  if (!apiKey && !accessToken) {
    throw new TMDBError(
      "TMDB is not configured. Set TMDB_API_KEY or TMDB_ACCESS_TOKEN in your environment.",
      500
    );
  }

  const url = new URL(`${TMDB_BASE}${path}`);
  url.searchParams.set("language", "en-US");
  if (!accessToken && apiKey) {
    url.searchParams.set("api_key", apiKey);
  }
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }

  // Connections to TMDB occasionally drop; retry those (and 5xx replies) twice before giving up.
  let res: Response | null = null;
  let lastError: unknown = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) await new Promise((r) => setTimeout(r, 250 * attempt));
    try {
      res = await fetch(url.toString(), {
        headers: getAuthHeaders(),
        next: { revalidate: revalidateSeconds },
        // A stalled connection otherwise hangs the whole page; give up and retry instead.
        signal: AbortSignal.timeout(10_000),
      });
      if (res.status < 500) break;
    } catch (err) {
      lastError = err;
      res = null;
    }
  }
  if (!res) {
    throw new TMDBError(
      `Network error contacting TMDB: ${(lastError as Error)?.message ?? "no response"}`,
      502
    );
  }

  if (res.status === 404) {
    throw new TMDBError("Not found", 404);
  }
  if (res.status === 429) {
    throw new TMDBError("TMDB rate limit exceeded, please try again shortly.", 429);
  }
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new TMDBError(`TMDB request failed (${res.status}): ${body}`, res.status);
  }

  return res.json() as Promise<T>;
}

export function isTMDBConfigured(): boolean {
  return Boolean(realEnv(process.env.TMDB_API_KEY) || realEnv(process.env.TMDB_ACCESS_TOKEN));
}
