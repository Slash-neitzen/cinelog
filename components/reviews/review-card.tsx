"use client";

import { useState } from "react";
import Link from "next/link";
import { Heart, MessageCircle, Loader2, Star } from "lucide-react";
import { UserAvatar } from "@/components/profile/user-avatar";
import { useToast } from "@/components/ui/toast";
import { timeAgo } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

export interface ReviewData {
  id: string;
  body: string;
  rating: number | null;
  created_at: string;
  user_id: string;
  profiles: { username: string; full_name: string; avatar_url: string | null } | null;
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
}

interface Comment {
  id: string;
  body: string;
  created_at: string;
  profiles: { username: string; avatar_url: string | null } | null;
}

export function ReviewCard({ review, isAuthenticated }: { review: ReviewData; isAuthenticated: boolean }) {
  const [liked, setLiked] = useState(review.likedByMe);
  const [likeCount, setLikeCount] = useState(review.likeCount);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [commentText, setCommentText] = useState("");
  const [posting, setPosting] = useState(false);
  const { toast } = useToast();

  async function toggleLike() {
    if (!isAuthenticated) {
      toast("Log in to like reviews", "info");
      return;
    }
    const next = !liked;
    setLiked(next);
    setLikeCount((c) => c + (next ? 1 : -1));
    try {
      const res = await fetch("/api/likes", {
        method: next ? "POST" : "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ reviewId: review.id }),
      });
      if (!res.ok) throw new Error();
    } catch {
      setLiked(!next);
      setLikeCount((c) => c + (next ? -1 : 1));
      toast("Couldn't update like", "error");
    }
  }

  async function loadComments() {
    setShowComments((v) => !v);
    if (comments === null) {
      try {
        const res = await fetch(`/api/comments?reviewId=${review.id}`);
        if (!res.ok) throw new Error();
        const data = await res.json();
        setComments(data.comments ?? []);
      } catch {
        setShowComments(false);
        toast("Couldn't load comments", "error");
      }
    }
  }

  async function postComment(e: React.FormEvent) {
    e.preventDefault();
    if (!commentText.trim()) return;
    setPosting(true);
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ reviewId: review.id, body: commentText }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "Couldn't post comment");
      const data = await res.json();
      setComments((prev) => [...(prev ?? []), data.comment]);
      setCommentText("");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Couldn't post comment", "error");
    } finally {
      setPosting(false);
    }
  }

  const name = review.profiles?.full_name || review.profiles?.username || "CineLog member";

  return (
    <div className="glass-panel rounded-2xl p-4">
      <div className="flex items-start gap-3">
        <UserAvatar src={review.profiles?.avatar_url} name={name} size="sm" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/profile/${review.profiles?.username}`} className="text-sm font-semibold text-white hover:text-white/75">
              {name}
            </Link>
            {review.rating && (
              <span className="flex items-center gap-0.5 text-xs font-medium text-accent-bright">
                <Star className="h-3 w-3 fill-current" /> {review.rating.toFixed(1)}
              </span>
            )}
            {/* "9 seconds ago" can tick over between the server render and the browser. */}
            <span suppressHydrationWarning className="text-xs text-muted-foreground">{timeAgo(review.created_at)}</span>
          </div>
          <p className="mt-1.5 whitespace-pre-wrap text-sm text-white/90">{review.body}</p>
          <div className="mt-3 flex items-center gap-4">
            <button onClick={toggleLike} aria-pressed={liked} aria-label={`${liked ? "Unlike" : "Like"} review (${likeCount} ${likeCount === 1 ? "like" : "likes"})`} className={cn("-my-1.5 flex min-h-[32px] items-center gap-1.5 text-xs font-medium", liked ? "text-accent-bright" : "text-muted hover:text-white")}>
              <Heart className={cn("h-3.5 w-3.5", liked && "fill-current")} /> {likeCount}
            </button>
            <button onClick={loadComments} aria-expanded={showComments} aria-label={`Comments (${comments?.length ?? review.commentCount})`} className="-my-1.5 flex min-h-[32px] items-center gap-1.5 text-xs font-medium text-muted hover:text-white">
              <MessageCircle className="h-3.5 w-3.5" /> {comments?.length ?? review.commentCount}
            </button>
          </div>

          {showComments && (
            <div className="mt-3 space-y-2 border-t border-surface-border pt-3">
              {comments === null && <Loader2 className="h-4 w-4 animate-spin text-muted" />}
              {comments?.map((c) => (
                <div key={c.id} className="flex items-start gap-2">
                  <UserAvatar src={c.profiles?.avatar_url} name={c.profiles?.username ?? "?"} size="xs" />
                  <p className="text-xs text-white/80">
                    <span className="font-semibold text-white">{c.profiles?.username}</span> {c.body}
                  </p>
                </div>
              ))}
              {isAuthenticated && (
                <form onSubmit={postComment} className="mt-2 flex gap-2">
                  <input
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Add a comment..."
                    className="flex-1 rounded-lg border border-surface-border bg-background px-3 py-1.5 text-xs text-white outline-none focus:border-accent"
                  />
                  <button
                    type="submit"
                    disabled={posting}
                    className="glass-accent rounded-full px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
                  >
                    Post
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
