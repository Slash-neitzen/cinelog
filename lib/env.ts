/**
 * Returns the value if it is a real setting, or undefined if it is empty or
 * still one of the placeholders copied from .env.example (e.g.
 * "your-tmdb-v3-api-key", "https://your-project-ref.supabase.co").
 *
 * Takes the value rather than the variable name so NEXT_PUBLIC_* variables
 * keep being referenced literally and still get inlined into client bundles.
 */
export function realEnv(value: string | undefined): string | undefined {
  const v = value?.trim();
  if (!v) return undefined;
  if (/(^|[/.-])your[-_]/i.test(v)) return undefined;
  return v;
}
