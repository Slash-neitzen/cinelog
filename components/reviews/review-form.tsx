"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { RatingStars } from "@/components/movie/rating-stars";
import { useToast } from "@/components/ui/toast";

export function ReviewForm({
  movieId,
  initialRating,
  initialBody,
}: {
  movieId: number;
  initialRating?: number | null;
  initialBody?: string;
}) {
  const [rating, setRating] = useState<number | null>(initialRating ?? null);
  const [body, setBody] = useState(initialBody ?? "");
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) {
      toast("Write something before posting", "error");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ movieId, rating, body }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Failed to post review");
      toast("Review posted", "success");
      setBody("");
      router.refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Something went wrong", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="mb-6 space-y-3 rounded-xl border border-surface-border bg-surface-card/60 p-4">
      <RatingStars value={rating} onChange={setRating} size="md" />
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={3}
        placeholder="Share your thoughts on this movie..."
        className="w-full resize-none rounded-lg border border-surface-border bg-background px-3 py-2 text-sm text-white outline-none placeholder:text-muted-foreground focus:border-accent"
      />
      <button
        type="submit"
        disabled={submitting}
        className="flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:bg-accent-bright disabled:opacity-60"
      >
        {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
        Post Review
      </button>
    </form>
  );
}
