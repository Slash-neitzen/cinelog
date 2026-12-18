"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { RecommendationCard } from "./recommendation-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Sparkles } from "lucide-react";
import type { TMDBMovieSummary } from "@/types/tmdb";

const MOODS = [
  { key: "happy", emoji: "\u{1F60A}", label: "Happy" },
  { key: "sad", emoji: "\u{1F622}", label: "Sad" },
  { key: "excited", emoji: "\u{1F525}", label: "Excited" },
  { key: "relaxed", emoji: "\u{1F60C}", label: "Relaxed" },
  { key: "thoughtful", emoji: "\u{1F9E0}", label: "Thoughtful" },
  { key: "scary", emoji: "\u{1F631}", label: "Scary" },
  { key: "romantic", emoji: "❤️", label: "Romantic" },
  { key: "mind-bending", emoji: "\u{1F92F}", label: "Mind-bending" },
];

const GENRES = ["Any", "Action", "Comedy", "Drama", "Horror", "Romance", "Science Fiction", "Thriller", "Animation"];
const DURATIONS = [
  { label: "Any Duration", value: "" },
  { label: "Under 90 min", value: "90" },
  { label: "Under 2 hours", value: "120" },
];
const LANGUAGES = [
  { label: "Any Language", value: "" },
  { label: "English", value: "en" },
  { label: "Korean", value: "ko" },
  { label: "Japanese", value: "ja" },
  { label: "Hindi", value: "hi" },
];

interface RecommendedMovieResult {
  movie: TMDBMovieSummary;
  explanation: string;
}

export function MoodSelector({ isAuthenticated }: { isAuthenticated: boolean }) {
  const [mood, setMood] = useState<string | null>(null);
  const [genre, setGenre] = useState("");
  const [duration, setDuration] = useState("");
  const [language, setLanguage] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<RecommendedMovieResult[] | null>(null);

  async function getRecommendations() {
    if (!mood) return;
    setLoading(true);
    try {
      const res = await fetch("/api/recommendations/mood", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          mood,
          genre: genre || null,
          maxRuntime: duration ? Number(duration) : null,
          language: language || null,
        }),
      });
      const data = await res.json();
      setResults(data.movies ?? []);
    } finally {
      setLoading(false);
    }
  }

  if (!isAuthenticated) {
    return <EmptyState icon={Sparkles} title="Log in for mood-based recommendations" description="Sign in to get personalized picks for tonight." />;
  }

  return (
    <div>
      <h2 className="text-lg font-semibold text-white">What should I watch tonight?</h2>
      <p className="mt-1 text-sm text-muted">Get personalized recommendations based on your mood, time, and preferences.</p>

      <div className="mt-5 grid grid-cols-4 gap-2 sm:grid-cols-8">
        {MOODS.map((m) => (
          <button
            key={m.key}
            onClick={() => setMood(m.key)}
            className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 transition ${
              mood === m.key ? "border-accent bg-accent-muted" : "border-surface-border bg-surface-card hover:border-accent/40"
            }`}
          >
            <span className="text-2xl">{m.emoji}</span>
            <span className="text-[11px] text-white">{m.label}</span>
          </button>
        ))}
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <select value={genre} onChange={(e) => setGenre(e.target.value === "Any" ? "" : e.target.value)} className="rounded-lg border border-surface-border bg-surface-card px-3 py-2.5 text-sm text-white">
          {GENRES.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
        <select value={duration} onChange={(e) => setDuration(e.target.value)} className="rounded-lg border border-surface-border bg-surface-card px-3 py-2.5 text-sm text-white">
          {DURATIONS.map((d) => (
            <option key={d.value} value={d.value}>
              {d.label}
            </option>
          ))}
        </select>
        <select value={language} onChange={(e) => setLanguage(e.target.value)} className="rounded-lg border border-surface-border bg-surface-card px-3 py-2.5 text-sm text-white">
          {LANGUAGES.map((l) => (
            <option key={l.value} value={l.value}>
              {l.label}
            </option>
          ))}
        </select>
      </div>

      <button
        onClick={getRecommendations}
        disabled={!mood || loading}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-accent py-3 text-sm font-semibold text-black transition hover:bg-accent-bright disabled:opacity-50 sm:w-auto sm:px-8"
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin" />}
        Get Recommendations
      </button>

      {results && (
        <div className="mt-8">
          {results.length === 0 ? (
            <EmptyState icon={Sparkles} title="No matches found" description="Try a different mood or loosen your filters." />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {results.map((r) => (
                <RecommendationCard key={r.movie.id} movie={r.movie} explanation={r.explanation} isAuthenticated={isAuthenticated} inWatchlist={false} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
