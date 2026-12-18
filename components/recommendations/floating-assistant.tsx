"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Clapperboard, X } from "lucide-react";
import { AIChat } from "./ai-chat";
import { cn } from "@/lib/utils/cn";

/**
 * The film-finder chat, a tap away on every page. On a movie page it knows which
 * film is open, so "More like this film" works without typing the title.
 */
export function FloatingAssistant({ isAuthenticated }: { isAuthenticated: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [movieTitle, setMovieTitle] = useState<string | undefined>();

  const movieMatch = pathname.match(/^\/movie\/(\d+)/);
  const movieId = movieMatch ? Number(movieMatch[1]) : undefined;

  useEffect(() => {
    if (!movieId) return setMovieTitle(undefined);
    // The page title is "<film> | CineLog" once the movie page has rendered.
    const read = () => {
      const t = document.title.replace(/\s*\|\s*CineLog$/, "");
      setMovieTitle(t && !t.startsWith("CineLog") ? t : undefined);
    };
    read();
    const timer = setTimeout(read, 800);
    return () => clearTimeout(timer);
  }, [movieId]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // The For you page already shows the full chat under "Ask".
  if (pathname.startsWith("/recommendations")) return null;

  return (
    <>
      {open && <button aria-label="Close film finder" onClick={() => setOpen(false)} className="fixed inset-0 z-[55] bg-black/30 sm:hidden" />}

      <section
        role="dialog"
        aria-label="Film finder"
        aria-hidden={!open}
        className={cn(
          "glass-thick fixed z-[60] flex flex-col overflow-hidden transition-all duration-300 ease-out",
          "inset-x-2 bottom-[calc(0.5rem+env(safe-area-inset-bottom))] top-[max(4.5rem,env(safe-area-inset-top))] rounded-[28px]",
          "sm:inset-x-auto sm:bottom-[calc(5.5rem+env(safe-area-inset-bottom))] sm:right-4 sm:top-auto sm:h-[min(640px,calc(100dvh-11rem))] sm:w-[400px] lg:bottom-6 lg:right-6 lg:h-[min(640px,calc(100dvh-7rem))]",
          open ? "visible translate-y-0 scale-100 opacity-100" : "pointer-events-none invisible translate-y-4 scale-[0.98] opacity-0"
        )}
      >
        <header className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="glass-accent flex h-8 w-8 items-center justify-center rounded-full">
              <Clapperboard className="h-4 w-4 text-white" strokeWidth={2} />
            </span>
            <div>
              <h2 className="font-sans text-sm font-semibold text-white">Film finder</h2>
              <p className="text-[11px] text-white/45">Similar films, moods and hidden gems</p>
            </div>
          </div>
          <button onClick={() => setOpen(false)} aria-label="Close" className="glass glass-interactive flex h-8 w-8 items-center justify-center rounded-full text-white/70">
            <X className="h-4 w-4" />
          </button>
        </header>
        {/* Keyed by film so each movie page starts a fresh conversation about that film. */}
        <div className="min-h-0 flex-1">
          <AIChat key={movieId ?? "general"} variant="panel" isAuthenticated={isAuthenticated} movieId={movieId} movieTitle={movieTitle} />
        </div>
      </section>

      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close film finder" : "Open film finder"}
        aria-expanded={open}
        className={cn(
          "glass fixed right-4 z-[45] flex h-12 items-center gap-2 rounded-full pl-3.5 pr-4 text-sm font-semibold text-white transition-all duration-300 hover:scale-[1.03] active:scale-95",
          "bottom-[calc(5.5rem+env(safe-area-inset-bottom))] lg:bottom-6 lg:right-6",
          open && "pointer-events-none scale-90 opacity-0"
        )}
      >
        <Clapperboard className="h-[18px] w-[18px] text-accent-bright" strokeWidth={2} />
        <span>{movieId ? "Find similar" : "Find a film"}</span>
      </button>
    </>
  );
}
