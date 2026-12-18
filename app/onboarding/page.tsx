"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Check, Loader2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { posterUrl } from "@/lib/tmdb/images";
import { cn } from "@/lib/utils/cn";
import { useToast } from "@/components/ui/toast";
import type { TMDBGenre, TMDBMovieSummary } from "@/types/tmdb";

export default function OnboardingPage() {
  const [genres, setGenres] = useState<TMDBGenre[]>([]);
  const [selectedGenres, setSelectedGenres] = useState<number[]>([]);
  const [query, setQuery] = useState("");
  const [movieResults, setMovieResults] = useState<TMDBMovieSummary[]>([]);
  const [selectedMovies, setSelectedMovies] = useState<TMDBMovieSummary[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [originalUsername, setOriginalUsername] = useState("");
  const [usernameStatus, setUsernameStatus] = useState<{ state: "idle" | "checking" | "ok" | "bad"; message?: string }>({ state: "idle" });
  const { toast } = useToast();
  const router = useRouter();

  // Pre-fill name and username (Google and phone sign-ups get a generated one).
  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      const { data } = await supabase.from("profiles").select("username, full_name").eq("id", user.id).maybeSingle();
      if (!data) return;
      setUsername(data.username);
      setOriginalUsername(data.username);
      setFullName(data.full_name ?? "");
    });
  }, []);

  useEffect(() => {
    const u = username.trim();
    if (!u || u === originalUsername) {
      setUsernameStatus({ state: "idle" });
      return;
    }
    setUsernameStatus({ state: "checking" });
    const controller = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/auth/check-username?username=${encodeURIComponent(u)}`, { signal: controller.signal })
        .then((r) => r.json())
        .then((d) => setUsernameStatus(d.available ? { state: "ok" } : { state: "bad", message: d.reason ?? "That username is already taken." }))
        .catch(() => {});
    }, 350);
    return () => {
      clearTimeout(t);
      controller.abort();
    };
  }, [username, originalUsername]);

  useEffect(() => {
    fetch("/api/genres")
      .then((r) => r.json())
      .then((d) => setGenres(d.genres ?? []));
  }, []);

  useEffect(() => {
    if (query.trim().length < 2) {
      setMovieResults([]);
      return;
    }
    const t = setTimeout(() => {
      fetch(`/api/movies/search?q=${encodeURIComponent(query)}`)
        .then((r) => r.json())
        .then((d) => setMovieResults(d.results ?? []));
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  function toggleGenre(id: number) {
    setSelectedGenres((prev) => (prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]));
  }

  function toggleMovie(movie: TMDBMovieSummary) {
    setSelectedMovies((prev) =>
      prev.some((m) => m.id === movie.id) ? prev.filter((m) => m.id !== movie.id) : prev.length < 6 ? [...prev, movie] : prev
    );
  }

  async function finish() {
    setSubmitting(true);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          genreIds: selectedGenres,
          favoriteMovieIds: selectedMovies.map((m) => m.id),
          ...(originalUsername ? { username: username.trim(), fullName: fullName.trim() } : {}),
        }),
      });
      if (res.status === 409) {
        setUsernameStatus({ state: "bad", message: "That username is already taken." });
        toast("That username is already taken. Please pick another.", "error");
        setSubmitting(false);
        return;
      }
      if (!res.ok) throw new Error();
      router.push("/");
      router.refresh();
    } catch {
      toast("Couldn't save your preferences. Please try again.", "error");
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-[28px] font-semibold leading-tight text-white sm:text-[32px]">Tell us what you love</h1>
      <p className="mt-1 text-sm text-muted">This powers your personalized recommendations from day one.</p>

      {originalUsername && (
        <section className="mt-8 grid gap-4 sm:grid-cols-2">
          <h2 className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/40 sm:col-span-2">About you</h2>
          <div>
            <label htmlFor="onboarding-name" className="mb-2 block text-[13px] font-medium text-white/80">Your name</label>
            <input
              id="onboarding-name"
              autoComplete="name"
              value={fullName}
              maxLength={80}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Alex Rivera"
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] px-3 py-2.5 text-sm text-white outline-none placeholder:text-muted-foreground focus:border-accent"
            />
          </div>
          <div>
            <label htmlFor="onboarding-username" className="mb-2 block text-[13px] font-medium text-white/80">Username</label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">@</span>
              <input
                id="onboarding-username"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                value={username}
                maxLength={30}
                onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))}
                aria-invalid={usernameStatus.state === "bad"}
                aria-describedby="onboarding-username-status"
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] py-2.5 pl-7 pr-9 text-sm text-white outline-none focus:border-accent"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2">
                {usernameStatus.state === "checking" && <Loader2 className="h-4 w-4 animate-spin text-muted" />}
                {usernameStatus.state === "ok" && <Check className="h-4 w-4 text-emerald-400" />}
                {usernameStatus.state === "bad" && <X className="h-4 w-4 text-accent-bright" />}
              </span>
            </div>
            <p id="onboarding-username-status" className={cn("mt-1 text-xs", usernameStatus.state === "bad" ? "text-accent-bright" : "text-muted")}>
              {usernameStatus.state === "bad" ? usernameStatus.message : "Letters, numbers and underscores. You can't change this later."}
            </p>
          </div>
        </section>
      )}

      <section className="mt-8">
        <h2 className="mb-3 text-[11px] font-medium uppercase tracking-[0.14em] text-white/40">Pick your favorite genres</h2>
        <div className="flex flex-wrap gap-2">
          {genres.map((g) => (
            <button
              key={g.id}
              onClick={() => toggleGenre(g.id)}
              className={cn(
                "rounded-full border px-4 py-2 text-sm font-medium transition",
                selectedGenres.includes(g.id)
                  ? "border-white bg-white text-black"
                  : "border-surface-border text-muted hover:text-white"
              )}
            >
              {g.name}
            </button>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-[11px] font-medium uppercase tracking-[0.14em] text-white/40">
          Favorite movies <span className="normal-case text-muted">(optional, up to 6)</span>
        </h2>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search for a movie..."
          className="w-full rounded-xl border border-white/10 bg-white/[0.04] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] px-3 py-2.5 text-sm text-white outline-none placeholder:text-muted-foreground focus:border-accent"
        />
        {movieResults.length > 0 && (
          <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4">
            {movieResults.slice(0, 8).map((m) => {
              const selected = selectedMovies.some((sm) => sm.id === m.id);
              return (
                <button key={m.id} onClick={() => toggleMovie(m)} className="relative overflow-hidden rounded-lg text-left">
                  <div className="relative aspect-[2/3] w-full bg-surface-card">
                    {posterUrl(m.poster_path) && (
                      <Image src={posterUrl(m.poster_path)!} alt={m.title} fill className="object-cover" />
                    )}
                    {selected && (
                      <div className="absolute inset-0 flex items-center justify-center bg-accent/40">
                        <Check className="h-8 w-8 text-white" />
                      </div>
                    )}
                  </div>
                  <p className="mt-1 line-clamp-1 text-xs text-white">{m.title}</p>
                </button>
              );
            })}
          </div>
        )}
        {selectedMovies.length > 0 && <p className="mt-2 text-xs text-muted">{selectedMovies.length}/6 selected</p>}
      </section>

      <button
        onClick={finish}
        disabled={submitting || selectedGenres.length === 0 || usernameStatus.state === "bad" || usernameStatus.state === "checking" || (!!originalUsername && username.trim().length < 3)}
        className="mt-10 flex w-full items-center justify-center gap-2 glass-accent rounded-full py-3 text-sm font-semibold text-white transition disabled:opacity-50"
      >
        {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
        Start exploring CineLog
      </button>
      {selectedGenres.length === 0 && <p className="mt-2 text-center text-xs text-muted">Pick at least one genre to continue.</p>}
    </div>
  );
}
