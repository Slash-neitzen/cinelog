"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Search, Loader2, Film, User, ListVideo } from "lucide-react";
import { posterUrl, profileUrl } from "@/lib/tmdb/images";
import { cn } from "@/lib/utils/cn";

interface SearchResults {
  movies: { id: number; title: string; poster_path: string | null; release_date?: string }[];
  people: { id: number; name: string; profile_path: string | null }[];
  lists: { id: string; name: string; owner_username: string }[];
}

export function SearchBar({ className, autoFocus = false }: { className?: string; autoFocus?: boolean }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    function onClickOutside(e: PointerEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onClickOutside);
    return () => document.removeEventListener("pointerdown", onClickOutside);
  }, []);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults(null);
      setError(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    // Each keystroke cancels the previous request, so a slow older response
    // can never overwrite the results for what the user typed last.
    const controller = new AbortController();
    const timeout = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: controller.signal });
        if (res.status === 429) throw new Error("You're searching too fast. Please wait a moment.");
        if (!res.ok) throw new Error("Search is unavailable right now. Please try again.");
        setResults(await res.json());
        setError(null);
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setResults(null);
        setError((err as Error).message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 300);
    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [query]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    router.push(`/discover?q=${encodeURIComponent(query.trim())}`);
    setOpen(false);
    (document.activeElement as HTMLElement | null)?.blur();
  }

  const hasResults = results && (results.movies.length || results.people.length || results.lists.length);

  return (
    <div ref={containerRef} className={cn("relative w-full", className)}>
      <form onSubmit={submit}>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" strokeWidth={1.8} />
          <input
            value={query}
            autoFocus={autoFocus}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setOpen(false);
                e.currentTarget.blur();
              }
            }}
            type="search"
            enterKeyHint="search"
            aria-label="Search movies, people and lists"
            autoComplete="off"
            placeholder="Search CineLog"
            className="h-9 w-full rounded-md border border-white/[0.08] bg-white/[0.04] pl-9 pr-9 text-sm text-white outline-none transition placeholder:text-white/35 hover:border-white/15 focus:border-white/25 focus:bg-white/[0.06]"
          />
          {loading && <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted" />}
        </div>
      </form>

      {open && query.trim().length >= 2 && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[70vh] overflow-y-auto rounded-lg border border-white/[0.08] bg-[#14161b] p-1.5 shadow-[0_16px_48px_-12px_rgba(0,0,0,0.7)]">
          {error && <p className="px-3 py-4 text-sm text-red-400">{error}</p>}
          {!error && !hasResults && loading && <p className="px-3 py-4 text-sm text-muted">Searching…</p>}
          {!error && !hasResults && !loading && results && (
            <p className="px-3 py-4 text-sm text-muted">No results for &quot;{query.trim()}&quot;</p>
          )}

          {!!results?.movies.length && (
            <div className="mb-2">
              <p className="px-3 py-1 text-[11px] font-medium uppercase tracking-[0.14em] text-white/35">Movies</p>
              {results.movies.slice(0, 5).map((m) => (
                <Link
                  key={m.id}
                  href={`/movie/${m.id}`}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 rounded-md px-3 py-2 hover:bg-white/[0.05]"
                >
                  <div className="relative h-12 w-9 shrink-0 overflow-hidden rounded bg-background">
                    {posterUrl(m.poster_path, "w92") ? (
                      <Image src={posterUrl(m.poster_path, "w92")!} alt={m.title} fill sizes="36px" className="object-cover" />
                    ) : (
                      <Film className="m-auto h-4 w-4 text-muted" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm text-white">{m.title}</p>
                    <p className="text-xs text-muted">{m.release_date?.slice(0, 4) || "TBA"}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {!!results?.people.length && (
            <div className="mb-2">
              <p className="px-3 py-1 text-[11px] font-medium uppercase tracking-[0.14em] text-white/35">People</p>
              {results.people.slice(0, 4).map((p) => (
                <Link
                  key={p.id}
                  href={`/discover?person=${p.id}&name=${encodeURIComponent(p.name)}`}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 rounded-md px-3 py-2 hover:bg-white/[0.05]"
                >
                  <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full bg-background">
                    {profileUrl(p.profile_path, "w45") ? (
                      <Image src={profileUrl(p.profile_path, "w45")!} alt={p.name} fill sizes="36px" className="object-cover" />
                    ) : (
                      <User className="m-auto h-4 w-4 text-muted" />
                    )}
                  </div>
                  <p className="text-sm text-white">{p.name}</p>
                </Link>
              ))}
            </div>
          )}

          {!!results?.lists.length && (
            <div>
              <p className="px-3 py-1 text-[11px] font-medium uppercase tracking-[0.14em] text-white/35">Lists</p>
              {results.lists.slice(0, 4).map((l) => (
                <Link
                  key={l.id}
                  href={`/lists/${l.id}`}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 rounded-md px-3 py-2 hover:bg-white/[0.05]"
                >
                  <ListVideo className="h-4 w-4 text-muted" />
                  <div>
                    <p className="text-sm text-white">{l.name}</p>
                    <p className="text-xs text-muted">by @{l.owner_username}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {!!results?.movies.length && (
            <Link
              href={`/discover?q=${encodeURIComponent(query.trim())}`}
              onClick={() => setOpen(false)}
              className="mt-1 block rounded-md border-t border-white/[0.06] px-3 py-2.5 text-center text-sm font-medium text-white/70 hover:bg-white/[0.05] hover:text-white"
            >
              See all results for “{query.trim()}”
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
