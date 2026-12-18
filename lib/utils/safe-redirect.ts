/**
 * Returns `target` only if it is a path on this site ("/watchlist",
 * "/movie/550?tab=reviews"); anything else -- "https://evil.example",
 * "//evil.example", "@evil.example", "/\evil.example" -- becomes `fallback`.
 * Prevents open redirects through ?redirectTo= after login.
 */
export function safeRedirectPath(target: string | null | undefined, fallback = "/"): string {
  if (!target || !target.startsWith("/") || target.startsWith("//") || target.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f\\]/.test(target)) return fallback;
  return target;
}
