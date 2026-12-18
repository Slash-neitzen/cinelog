"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUp, Film, Loader2, Star } from "lucide-react";
import { WatchlistButton } from "@/components/movie/watchlist-button";
import { posterUrl, releaseYear } from "@/lib/tmdb/images";
import { cn } from "@/lib/utils/cn";
import type { TMDBMovieSummary } from "@/types/tmdb";

type Suggestion = TMDBMovieSummary & { reason: string };

interface ChatMessage {
  id: number;
  role: "user" | "assistant";
  text: string;
  movies?: Suggestion[];
  unverified?: string[];
}

const STARTERS = ["Movies like Inception", "Something like Parasite", "Funny animated films", "A highly rated Korean thriller"];
const FOLLOW_UPS = ["Show me more", "Only from the 2010s", "Something lighter"];

const WELCOME: ChatMessage = {
  id: 0,
  role: "assistant",
  text: "Name a film you loved and I'll find similar ones, or describe a mood, genre or decade.",
};

export function AIChat({
  isAuthenticated,
  variant = "page",
  movieId,
  movieTitle,
}: {
  isAuthenticated: boolean;
  /** "page" for the For you tab, "panel" for the floating assistant. */
  variant?: "page" | "panel";
  /** The film on screen, so "More like this film" works on movie pages. */
  movieId?: number;
  movieTitle?: string;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [lastReferenceId, setLastReferenceId] = useState<number | undefined>();
  const [shownIds, setShownIds] = useState<number[]>([]);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function send(text: string) {
    const message = text.trim();
    if (!message || loading) return;
    setMessages((prev) => [...prev, { id: Date.now(), role: "user", text: message }]);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/ai/movie-assistant", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message, context: { movieId, lastReferenceId, shownIds: shownIds.slice(-120) } }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong. Try again.");
      const movies: Suggestion[] = data.movies ?? [];
      if (data.referenceId) setLastReferenceId(data.referenceId);
      setShownIds((prev) => [...prev, ...movies.map((m) => m.id)]);
      setMessages((prev) => [...prev, { id: Date.now() + 1, role: "assistant", text: data.reply, movies, unverified: data.unverifiedReferences }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, role: "assistant", text: err instanceof Error ? err.message : "Something went wrong. Try again." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  const panel = variant === "panel";
  const hasAnswered = messages.length > 1;
  const chips = hasAnswered
    ? FOLLOW_UPS
    : movieId
      ? [`More like ${movieTitle ?? "this film"}`, ...STARTERS.slice(0, 2)]
      : STARTERS;

  return (
    <div className={cn("flex min-h-0 flex-col", panel ? "h-full" : "glass-panel h-[640px] max-h-[75vh] rounded-2xl")}>
      <div ref={listRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4" aria-live="polite">
        {messages.map((m) =>
          m.role === "user" ? (
            <div key={m.id} className="flex justify-end">
              <p className="glass-accent max-w-[85%] rounded-[20px] rounded-br-md px-4 py-2 text-sm text-white">{m.text}</p>
            </div>
          ) : (
            <div key={m.id} className="space-y-2.5">
              <p className="max-w-[92%] text-sm leading-relaxed text-white/85">{m.text}</p>
              {m.unverified && m.unverified.length > 0 && (
                <p className="text-xs text-white/45">Couldn&apos;t find: {m.unverified.join(", ")}</p>
              )}
              {m.movies && m.movies.length > 0 && (
                <ul className={cn("grid gap-2", !panel && "sm:grid-cols-2")}>
                  {m.movies.map((movie) => (
                    <li key={movie.id}>
                      <SuggestionRow movie={movie} isAuthenticated={isAuthenticated} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )
        )}
        {loading && (
          <p className="flex items-center gap-2 text-sm text-white/50">
            <Loader2 className="h-4 w-4 animate-spin" /> Finding films…
          </p>
        )}
      </div>

      <div className="flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
        {chips.map((c) => (
          <button
            key={c}
            onClick={() => send(c.startsWith("More like ") && movieId ? "More like this film" : c)}
            disabled={loading}
            className="glass glass-interactive shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-xs text-white/80 disabled:opacity-50"
          >
            {c}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="p-3 pt-1"
      >
        <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] py-1 pl-4 pr-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.07)] focus-within:border-white/25">
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={500}
            aria-label="Ask about films"
            placeholder={movieId ? `Films like ${movieTitle ?? "this one"}…` : "Films like Interstellar…"}
            className="min-w-0 flex-1 bg-transparent py-1.5 text-[16px] text-white outline-none placeholder:text-white/35 sm:text-sm"
          />
          <button
            type="submit"
            aria-label="Send"
            disabled={loading || !input.trim()}
            className="glass-accent flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white transition disabled:opacity-40"
          >
            <ArrowUp className="h-4 w-4" strokeWidth={2.4} />
          </button>
        </div>
      </form>
    </div>
  );
}

function SuggestionRow({ movie, isAuthenticated }: { movie: Suggestion; isAuthenticated: boolean }) {
  const poster = posterUrl(movie.poster_path, "w185");
  return (
    <div className="glass-panel flex gap-3 rounded-2xl p-2.5">
      <Link href={`/movie/${movie.id}`} className="relative h-[84px] w-14 shrink-0 overflow-hidden rounded-lg bg-white/[0.04]">
        {poster ? (
          <Image src={poster} alt="" fill sizes="56px" className="object-cover" />
        ) : (
          <Film className="absolute inset-0 m-auto h-5 w-5 text-white/30" />
        )}
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link href={`/movie/${movie.id}`} className="line-clamp-1 text-sm font-semibold text-white hover:text-white/75">
              {movie.title}
            </Link>
            <p className="mt-0.5 flex items-center gap-2 text-xs text-white/45">
              <span>{releaseYear(movie.release_date)}</span>
              {movie.vote_average > 0 && (
                <span className="flex items-center gap-0.5 text-amber-400">
                  <Star className="h-3 w-3 fill-current" /> {movie.vote_average.toFixed(1)}
                </span>
              )}
            </p>
          </div>
          <WatchlistButton
            movieId={movie.id}
            movieSummary={{ title: movie.title, poster_path: movie.poster_path, release_date: movie.release_date, vote_average: movie.vote_average, genre_ids: movie.genre_ids }}
            initialInWatchlist={false}
            isAuthenticated={isAuthenticated}
            variant="icon"
            className="h-8 w-8"
          />
        </div>
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-white/55">{movie.reason}</p>
      </div>
    </div>
  );
}
