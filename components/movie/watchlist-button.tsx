"use client";

import { useState, useTransition } from "react";
import { Bookmark, BookmarkCheck, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { useToast } from "@/components/ui/toast";
import { useRouter } from "next/navigation";

interface WatchlistButtonProps {
  movieId: number;
  movieSummary: { title: string; poster_path: string | null; release_date?: string | null; vote_average?: number | null; genre_ids?: number[] };
  initialInWatchlist: boolean;
  isAuthenticated: boolean;
  variant?: "icon" | "full";
  className?: string;
}

export function WatchlistButton({
  movieId,
  movieSummary,
  initialInWatchlist,
  isAuthenticated,
  variant = "full",
  className,
}: WatchlistButtonProps) {
  const [inWatchlist, setInWatchlist] = useState(initialInWatchlist);
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();
  const router = useRouter();

  function toggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      router.push(`/login?redirectTo=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      return;
    }
    const next = !inWatchlist;
    setInWatchlist(next);
    startTransition(async () => {
      try {
        const res = await fetch("/api/watchlist", {
          method: next ? "POST" : "DELETE",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ movieId, movie: movieSummary }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || "Couldn't update your watchlist. Please try again.");
        }
        toast(next ? "Added to watchlist" : "Removed from watchlist", "success");
      } catch (err) {
        setInWatchlist(!next);
        toast(err instanceof Error && err.message ? err.message : "Couldn't update your watchlist. Please try again.", "error");
      }
    });
  }

  if (variant === "icon") {
    return (
      <button
        onClick={toggle}
        disabled={isPending}
        aria-label={inWatchlist ? "Remove from watchlist" : "Add to watchlist"}
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-full bg-black/60 backdrop-blur transition hover:bg-black/80",
          className
        )}
      >
        {isPending ? (
          <Loader2 className="h-4 w-4 animate-spin text-white" />
        ) : inWatchlist ? (
          <BookmarkCheck className="h-4 w-4 text-accent-bright" />
        ) : (
          <Bookmark className="h-4 w-4 text-white" />
        )}
      </button>
    );
  }

  return (
    <button
      onClick={toggle}
      disabled={isPending}
      className={cn(
        "inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition",
        inWatchlist ? "bg-surface-card text-white hover:bg-surface-border" : "bg-accent text-white hover:bg-accent-bright",
        className
      )}
    >
      {isPending ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : inWatchlist ? (
        <BookmarkCheck className="h-4 w-4" />
      ) : (
        <Bookmark className="h-4 w-4" />
      )}
      {inWatchlist ? "In Watchlist" : "Add to Watchlist"}
    </button>
  );
}
