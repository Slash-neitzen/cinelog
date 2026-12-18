import Link from "next/link";
import Image from "next/image";
import { Bookmark, MessageSquare, Star } from "lucide-react";
import { UserAvatar } from "./user-avatar";
import { posterUrl } from "@/lib/tmdb/images";
import { timeAgo } from "@/lib/utils/format";
import type { ActivityEvent } from "@/lib/social/activity";

const ICONS = { watched: Star, reviewed: MessageSquare, watchlist_add: Bookmark };
const VERBS = { watched: "watched", reviewed: "reviewed", watchlist_add: "added to their watchlist" };

export function ActivityCard({ event }: { event: ActivityEvent }) {
  const Icon = ICONS[event.type];
  const poster = posterUrl(event.movie.poster_path, "w92");

  return (
    <div className="flex gap-3 rounded-xl border border-surface-border bg-surface-card/60 p-4">
      <UserAvatar src={event.user.avatar_url} name={event.user.full_name || event.user.username} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="text-sm text-white">
          <Link href={`/profile/${event.user.username}`} className="font-semibold hover:text-accent-bright">
            {event.user.full_name || event.user.username}
          </Link>{" "}
          <span className="text-muted">{VERBS[event.type]}</span>{" "}
          <Link href={`/movie/${event.movie.id}`} className="font-semibold hover:text-accent-bright">
            {event.movie.title}
          </Link>
        </p>
        {event.type === "watched" && event.rating && (
          <div className="mt-1 flex items-center gap-1 text-xs text-accent-bright">
            <Star className="h-3 w-3 fill-current" /> {event.rating.toFixed(1)}
          </div>
        )}
        {event.reviewExcerpt && <p className="mt-1.5 line-clamp-2 text-sm text-muted">&ldquo;{event.reviewExcerpt}&rdquo;</p>}
        <p className="mt-1.5 flex items-center gap-1 text-xs text-muted-foreground">
          <Icon className="h-3 w-3" /> {timeAgo(event.createdAt)}
        </p>
      </div>
      {poster && (
        <Link href={`/movie/${event.movie.id}`} className="relative h-16 w-11 shrink-0 overflow-hidden rounded-md bg-background">
          <Image src={poster} alt={event.movie.title} fill className="object-cover" />
        </Link>
      )}
    </div>
  );
}
