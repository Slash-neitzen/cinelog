import { NextResponse } from "next/server";
import type { ZodError } from "zod";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function zodError(error: ZodError) {
  return NextResponse.json({ error: "Invalid request", issues: error.flatten() }, { status: 400 });
}

export function unauthorized() {
  return jsonError("You must be signed in to do that.", 401);
}

export async function handleRouteError(err: unknown) {
  if (err instanceof Error && err.message === "UNAUTHENTICATED") return unauthorized();
  console.error(err);
  const message = err instanceof Error ? err.message : "Unexpected server error";
  return jsonError(message, 500);
}
