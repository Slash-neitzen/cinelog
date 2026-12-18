/**
 * The caller's IP for rate limiting. x-forwarded-for can be a list
 * ("client, proxy1, proxy2"); the first entry is the client.
 */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "anon";
}
