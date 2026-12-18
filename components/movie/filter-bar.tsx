"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { SlidersHorizontal } from "lucide-react";
import type { TMDBGenre } from "@/types/tmdb";

const YEARS = Array.from({ length: 45 }, (_, i) => new Date().getFullYear() - i);
const LANGUAGES = [
  { code: "", label: "Any language" },
  { code: "en", label: "English" },
  { code: "ko", label: "Korean" },
  { code: "ja", label: "Japanese" },
  { code: "fr", label: "French" },
  { code: "es", label: "Spanish" },
  { code: "hi", label: "Hindi" },
  { code: "te", label: "Telugu" },
  { code: "ta", label: "Tamil" },
  { code: "it", label: "Italian" },
];
const RATINGS = [
  { value: "", label: "Any rating" },
  { value: "9", label: "9+" },
  { value: "8", label: "8+" },
  { value: "7", label: "7+" },
  { value: "6", label: "6+" },
];
const RUNTIMES = [
  { value: "", label: "Any runtime" },
  { value: "short", label: "Under 90 min" },
  { value: "medium", label: "90-150 min" },
  { value: "long", label: "Over 150 min" },
];
const SORTS = [
  { value: "popular", label: "Popularity" },
  { value: "top_rated", label: "Top rated" },
  { value: "newest", label: "Newest" },
  { value: "title", label: "Title A-Z" },
];

export function FilterBar({ genres }: { genres: TMDBGenre[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function setParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    params.delete("page");
    router.push(`${pathname}?${params.toString()}`);
  }

  const selectClass =
    "rounded-lg border border-surface-border bg-surface-card px-3 py-2 text-sm text-white outline-none focus:border-accent";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <SlidersHorizontal className="hidden h-4 w-4 text-muted sm:block" />
      <select className={selectClass} value={searchParams.get("genre") ?? ""} onChange={(e) => setParam("genre", e.target.value)}>
        <option value="">All genres</option>
        {genres.map((g) => (
          <option key={g.id} value={g.id}>
            {g.name}
          </option>
        ))}
      </select>
      <select className={selectClass} value={searchParams.get("year") ?? ""} onChange={(e) => setParam("year", e.target.value)}>
        <option value="">Any year</option>
        {YEARS.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
      <select className={selectClass} value={searchParams.get("language") ?? ""} onChange={(e) => setParam("language", e.target.value)}>
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.label}
          </option>
        ))}
      </select>
      <select className={selectClass} value={searchParams.get("rating") ?? ""} onChange={(e) => setParam("rating", e.target.value)}>
        {RATINGS.map((r) => (
          <option key={r.value} value={r.value}>
            {r.label}
          </option>
        ))}
      </select>
      <select className={selectClass} value={searchParams.get("runtime") ?? ""} onChange={(e) => setParam("runtime", e.target.value)}>
        {RUNTIMES.map((r) => (
          <option key={r.value} value={r.value}>
            {r.label}
          </option>
        ))}
      </select>
      <select className={selectClass} value={searchParams.get("sort") ?? "popular"} onChange={(e) => setParam("sort", e.target.value)}>
        {SORTS.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
    </div>
  );
}
