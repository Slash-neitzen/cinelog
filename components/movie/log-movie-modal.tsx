"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/modal";
import { RatingStars } from "./rating-stars";
import { useToast } from "@/components/ui/toast";
import { Loader2 } from "lucide-react";

interface LogMovieModalProps {
  open: boolean;
  onClose: () => void;
  movieId: number;
  movieTitle: string;
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function LogMovieModal({ open, onClose, movieId, movieTitle }: LogMovieModalProps) {
  const [watchedDate, setWatchedDate] = useState(todayISO());
  const [rating, setRating] = useState<number | null>(null);
  const [review, setReview] = useState("");
  const [postAsReview, setPostAsReview] = useState(true);
  const [isRewatch, setIsRewatch] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/log-movie", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          movieId,
          watchedDate,
          rating,
          reviewText: review || null,
          isRewatch,
          postAsReview: postAsReview && review.trim().length > 0,
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Failed to log movie");
      toast(`Logged "${movieTitle}"`, "success");
      onClose();
      router.refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Something went wrong", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={`Log "${movieTitle}"`}>
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="log-watched-date" className="mb-2 block text-[13px] font-medium text-white/80">Watched date</label>
          <input
            id="log-watched-date"
            type="date"
            required
            max={todayISO()}
            value={watchedDate}
            onChange={(e) => setWatchedDate(e.target.value)}
            className="w-full rounded-lg border border-surface-border bg-background px-3 py-2 text-sm text-white outline-none focus:border-accent"
          />
        </div>

        <div>
          <p className="mb-2 block text-[13px] font-medium text-white/80">Your rating</p>
          <RatingStars value={rating} onChange={setRating} size="lg" />
        </div>

        <div>
          <label htmlFor="log-review" className="mb-2 block text-[13px] font-medium text-white/80">Review (optional)</label>
          <textarea
            id="log-review"
            value={review}
            onChange={(e) => setReview(e.target.value)}
            rows={4}
            placeholder="What did you think?"
            className="w-full resize-none rounded-lg border border-surface-border bg-background px-3 py-2 text-sm text-white outline-none placeholder:text-muted-foreground focus:border-accent"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm text-white">
            <input
              type="checkbox"
              checked={isRewatch}
              onChange={(e) => setIsRewatch(e.target.checked)}
              className="h-4 w-4 rounded border-surface-border bg-background accent-accent"
            />
            This is a rewatch
          </label>
          {review.trim().length > 0 && (
            <label className="flex items-center gap-2 text-sm text-white">
              <input
                type="checkbox"
                checked={postAsReview}
                onChange={(e) => setPostAsReview(e.target.checked)}
                className="h-4 w-4 rounded border-surface-border bg-background accent-accent"
              />
              Post this as a public review
            </label>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent py-2.5 text-sm font-semibold text-white transition hover:bg-accent-dim disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Save log
        </button>
      </form>
    </Modal>
  );
}
