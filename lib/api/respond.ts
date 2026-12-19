import { NextResponse } from "next/server";
import type { ZodError } from "zod";
import { TMDBError } from "@/lib/tmdb/client";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function zodError(error: ZodError) {
  return NextResponse.json({ error: "Invalid request", issues: error.flatten() }, { status: 400 });
}

export function unauthorized() {
  return jsonError("You must be signed in to do that.", 401);
}

/**
 * Turns an unexpected error into a response. The full error is logged on the
 * server; users only ever see a short, friendly message (never raw TMDB or
 * database error text).
 */
export async function handleRouteError(err: unknown) {
  if (err instanceof Error && err.message === "UNAUTHENTICATED") return unauthorized();
  console.error(err);
  if (err instanceof TMDBError) {
    if (err.status === 404) return jsonError("We couldn't find that movie.", 404);
    if (err.status === 429) return jsonError("Movie data is busy right now. Please try again in a moment.", 503);
    return jsonError("Movie data is temporarily unavailable. Please try again shortly.", 502);
  }
  // Postgres: a malformed id (22P02 invalid text, e.g. "not-a-uuid") means nothing by that id exists.
  const code = (err as { code?: string } | null)?.code;
  if (code === "22P02") return jsonError("Not found", 404);
  return jsonError("Something went wrong. Please try again.", 500);
}
