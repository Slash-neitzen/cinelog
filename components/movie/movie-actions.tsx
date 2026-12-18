"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Share2, Clapperboard, Check } from "lucide-react";
import { WatchlistButton } from "./watchlist-button";
import { RatingStars } from "./rating-stars";
import { LogMovieModal } from "./log-movie-modal";
import { useToast } from "@/components/ui/toast";

export function MovieActions({
  movieId,
  movieTitle,
  movieSummary,
  isAuthenticated,
  initialInWatchlist,
  initialRating,
}: {
  movieId: number;
  movieTitle: string;
  movieSummary: { title: string; poster_path: string | null; release_date?: string | null; vote_average?: number | null; genre_ids?: number[] };
  isAuthenticated: boolean;
  initialInWatchlist: boolean;
  initialRating: number | null;
}) {
  const [rating, setRating] = useState<number | null>(initialRating);
  const [modalOpen, setModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  async function handleRate(value: number) {
    if (!isAuthenticated) {
      router.push(`/login?redirectTo=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      return;
    }
    const previous = rating;
    setRating(value);
    try {
      const res = await fetch("/api/ratings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ movieId, rating: value }),
      });
      if (!res.ok) throw new Error();
      toast(`Rated ${value.toFixed(1)}/5`, "success");
      router.refresh();
    } catch {
      setRating(previous);
      toast("Couldn't save your rating. Please try again.", "error");
    }
  }

  async function handleShare() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: movieTitle, url });
      } catch {
        // Cancelling the share sheet (common on iPhone/iPad) is not an error.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast("Link copied to clipboard", "success");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast("Couldn't copy the link", "error");
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <WatchlistButton movieId={movieId} movieSummary={movieSummary} initialInWatchlist={initialInWatchlist} isAuthenticated={isAuthenticated} />
        <button
          onClick={() => (isAuthenticated ? setModalOpen(true) : router.push(`/login?redirectTo=${encodeURIComponent(window.location.pathname + window.location.search)}`))}
          className="glass glass-interactive inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold text-white"
        >
          <Clapperboard className="h-4 w-4" /> Log film
        </button>
        <div className="glass flex h-10 items-center gap-2 rounded-full px-3.5">
          <RatingStars value={rating} onChange={handleRate} size="sm" />
        </div>
        <Link
          href="?tab=reviews"
          scroll={false}
          className="glass glass-interactive inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold text-white"
        >
          Write review
        </Link>
        <button
          onClick={handleShare}
          aria-label="Share"
          className="glass glass-interactive inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold text-white"
        >
          {copied ? <Check className="h-4 w-4 text-accent-bright" /> : <Share2 className="h-4 w-4" />}
        </button>
      </div>
      <LogMovieModal open={modalOpen} onClose={() => setModalOpen(false)} movieId={movieId} movieTitle={movieTitle} />
    </>
  );
}
