"use client";

import { useRef, useState } from "react";
import { Loader2, Send, MessageSquareText } from "lucide-react";
import { RecommendationCard } from "./recommendation-card";
import type { TMDBMovieSummary } from "@/types/tmdb";

interface ChatMessage {
  id: number;
  role: "user" | "assistant";
  text: string;
  movies?: (TMDBMovieSummary & { reason: string })[];
  unverified?: string[];
}

const SUGGESTIONS = [
  "I want a mind-bending sci-fi movie like Interstellar",
  "Something funny and relaxing for tonight",
  "A highly rated Korean thriller",
  "Movies like The Dark Knight but shorter",
];

export function AIChat({ isAuthenticated }: { isAuthenticated: boolean }) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 0,
      role: "assistant",
      text: "Tell me what you're in the mood for -- a genre, a mood, or \"something like <a movie>\" -- and I'll find real movies for you.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  async function send(text: string) {
    if (!text.trim() || loading) return;
    const userMsg: ChatMessage = { id: Date.now(), role: "user", text };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/ai/movie-assistant", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong");
      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, role: "assistant", text: data.reply, movies: data.movies, unverified: data.unverifiedReferences },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, role: "assistant", text: err instanceof Error ? err.message : "Something went wrong. Try again." },
      ]);
    } finally {
      setLoading(false);
      setTimeout(() => listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" }), 50);
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="rounded-lg border border-white/[0.07] bg-surface-card/60 p-8 text-center">
        <MessageSquareText className="mx-auto h-7 w-7 text-white/40" strokeWidth={1.6} />
        <h3 className="mt-3 font-semibold text-white">Log in to ask for recommendations</h3>
        <p className="mt-1 text-sm text-muted">Describe what you are in the mood for and get real films back.</p>
      </div>
    );
  }

  return (
    <div className="flex h-[600px] flex-col rounded-lg border border-white/[0.07] bg-surface-card/60">
      <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.map((m) => (
          <div key={m.id} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
            <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${m.role === "user" ? "bg-accent text-white" : "bg-surface text-white"}`}>
              <p>{m.text}</p>
              {m.unverified && m.unverified.length > 0 && (
                <p className="mt-1 text-xs opacity-70">Couldn&apos;t verify: {m.unverified.join(", ")}</p>
              )}
              {m.movies && m.movies.length > 0 && (
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {m.movies.map((movie) => (
                    <RecommendationCard key={movie.id} movie={movie} explanation={movie.reason} isAuthenticated={isAuthenticated} inWatchlist={false} />
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="flex items-center gap-2 rounded-2xl bg-surface px-4 py-2.5 text-sm text-muted">
              <Loader2 className="h-4 w-4 animate-spin" /> Searching TMDB...
            </div>
          </div>
        )}
      </div>

      {messages.length <= 1 && (
        <div className="flex flex-wrap gap-2 border-t border-surface-border p-3">
          {SUGGESTIONS.map((s) => (
            <button key={s} onClick={() => send(s)} className="rounded-md border border-white/10 px-3 py-1.5 text-xs text-white/60 transition hover:border-white/25 hover:text-white">
              {s}
            </button>
          ))}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="flex items-center gap-2 border-t border-surface-border p-3"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask for a movie recommendation..."
          className="flex-1 rounded-lg border border-surface-border bg-background px-3 py-2.5 text-sm text-white outline-none placeholder:text-muted-foreground focus:border-accent"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-white transition hover:bg-accent-dim disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
