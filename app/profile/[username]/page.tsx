import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Settings, Star } from "lucide-react";
import { getSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { computeTasteProfile } from "@/lib/recommendations/profile";
import { getActivityFeed } from "@/lib/social/activity";
import { UserAvatar } from "@/components/profile/user-avatar";
import { FollowButton } from "@/components/profile/follow-button";
import { ActivityCard } from "@/components/profile/activity-card";
import { ReviewCard, type ReviewData } from "@/components/reviews/review-card";
import { ListCard, listPosterPaths, type ListCardData } from "@/components/lists/list-card";
import { EmptyState } from "@/components/ui/empty-state";
import { posterUrl, releaseYear } from "@/lib/tmdb/images";
import { cn } from "@/lib/utils/cn";
import { Film, MessageSquareOff, ListVideo, Heart } from "lucide-react";

const TABS = ["activity", "reviews", "favorites", "lists", "stats"] as const;

export async function generateMetadata({ params }: { params: { username: string } }): Promise<Metadata> {
  const supabase = createClient();
  const { data } = await supabase.from("profiles").select("username, full_name").eq("username", params.username.toLowerCase()).maybeSingle();
  if (!data) return { title: "Profile not found" };
  return { title: data.full_name ? `${data.full_name} (@${data.username})` : `@${data.username}` };
}

export default async function ProfilePage({
  params,
  searchParams,
}: {
  params: { username: string };
  searchParams: Record<string, string | undefined>;
}) {
  const supabase = createClient();
  const { data: profile } = await supabase.from("profiles").select("*").eq("username", params.username.toLowerCase()).maybeSingle();
  if (!profile) notFound();

  const session = await getSession().catch(() => null);
  const isOwnProfile = session?.userId === profile.id;
  const tab = (TABS as readonly string[]).includes(searchParams.tab ?? "") ? (searchParams.tab as (typeof TABS)[number]) : "activity";

  const [
    { count: watchedCount },
    { count: reviewCount },
    { count: listCount },
    { count: followerCount },
    { count: followingCount },
    { data: isFollowingRow },
  ] = await Promise.all([
    supabase.from("watch_history").select("id", { count: "exact", head: true }).eq("user_id", profile.id),
    supabase.from("reviews").select("id", { count: "exact", head: true }).eq("user_id", profile.id),
    supabase.from("lists").select("id", { count: "exact", head: true }).eq("user_id", profile.id).eq("visibility", "public"),
    supabase.from("follows").select("follower_id", { count: "exact", head: true }).eq("following_id", profile.id),
    supabase.from("follows").select("following_id", { count: "exact", head: true }).eq("follower_id", profile.id),
    session
      ? supabase.from("follows").select("follower_id").eq("follower_id", session.userId).eq("following_id", profile.id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <UserAvatar src={profile.avatar_url} name={profile.full_name || profile.username} size="xl" />
          <div>
            <h1 className="text-xl font-semibold text-white">{profile.full_name || profile.username}</h1>
            <p className="text-sm text-muted">@{profile.username}</p>
            {profile.bio && <p className="mt-1 max-w-md text-sm text-white/80">{profile.bio}</p>}
          </div>
        </div>
        {isOwnProfile ? (
          <Link href="/settings" className="flex items-center gap-2 rounded-lg border border-surface-border px-4 py-2 text-sm font-semibold text-white hover:bg-surface-card">
            <Settings className="h-4 w-4" /> Edit profile
          </Link>
        ) : (
          <FollowButton targetUserId={profile.id} initialFollowing={!!isFollowingRow} isAuthenticated={!!session} />
        )}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          ["Movies watched", watchedCount ?? 0],
          ["Reviews", reviewCount ?? 0],
          ["Lists", listCount ?? 0],
          ["Followers", followerCount ?? 0],
          ["Following", followingCount ?? 0],
        ].map(([label, value]) => (
          <div key={label as string} className="rounded-lg border border-white/[0.07] bg-surface-card/60 p-3 text-center">
            <p className="text-lg font-semibold text-white">{value}</p>
            <p className="text-xs text-muted">{label}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 flex gap-1 overflow-x-auto border-b border-surface-border">
        {TABS.map((t) => (
          <Link
            key={t}
            href={`/profile/${profile.username}?tab=${t}`}
            scroll={false}
            className={cn(
              "whitespace-nowrap px-4 py-2.5 text-sm font-medium capitalize",
              tab === t ? "border-b-2 border-accent text-white" : "text-muted hover:text-white"
            )}
          >
            {t}
          </Link>
        ))}
      </div>

      <div className="py-6">
        {tab === "activity" && <ActivityTab userId={profile.id} />}
        {tab === "reviews" && <ReviewsTab userId={profile.id} isAuthenticated={!!session} />}
        {tab === "favorites" && <FavoritesTab userId={profile.id} />}
        {tab === "lists" && <ListsTab userId={profile.id} username={profile.username} isOwnProfile={isOwnProfile} />}
        {tab === "stats" && <StatsTab userId={profile.id} />}
      </div>
    </div>
  );
}

async function ActivityTab({ userId }: { userId: string }) {
  const supabase = createClient();
  const events = await getActivityFeed(supabase, [userId], 25);
  if (events.length === 0) return <EmptyState icon={Film} title="No activity yet" />;
  return (
    <div className="space-y-3">
      {events.map((e) => (
        <ActivityCard key={e.id} event={e} />
      ))}
    </div>
  );
}

async function ReviewsTab({ userId, isAuthenticated }: { userId: string; isAuthenticated: boolean }) {
  const supabase = createClient();
  const { data: rows } = await supabase
    .from("reviews")
    .select("*, profiles(username, full_name, avatar_url), likes(user_id), comments(id)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  const reviews: ReviewData[] = (rows ?? []).map((r: any) => ({
    id: r.id,
    body: r.body,
    rating: r.rating,
    created_at: r.created_at,
    user_id: r.user_id,
    profiles: r.profiles,
    likeCount: r.likes?.length ?? 0,
    commentCount: r.comments?.length ?? 0,
    likedByMe: false,
  }));

  if (reviews.length === 0) return <EmptyState icon={MessageSquareOff} title="No reviews yet" />;
  return (
    <div className="space-y-3">
      {reviews.map((r) => (
        <ReviewCard key={r.id} review={r} isAuthenticated={isAuthenticated} />
      ))}
    </div>
  );
}

async function FavoritesTab({ userId }: { userId: string }) {
  const supabase = createClient();
  const { data: favorites } = await supabase.from("favorite_movies").select("movie_id, movies(*)").eq("user_id", userId).order("position");
  const { data: genres } = await supabase.from("favorite_genres").select("genre_name").eq("user_id", userId);

  const movies = (favorites ?? []).map((f: any) => (Array.isArray(f.movies) ? f.movies[0] : f.movies)).filter(Boolean);

  return (
    <div>
      {genres && genres.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-2">
          {genres.map((g) => (
            <span key={g.genre_name} className="flex items-center gap-1 rounded border border-white/15 px-2.5 py-1 text-xs font-medium text-white/80">
              <Heart className="h-3 w-3 fill-current" /> {g.genre_name}
            </span>
          ))}
        </div>
      )}
      {movies.length === 0 ? (
        <EmptyState icon={Heart} title="No favorite movies yet" />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {movies.map((m: any) => (
            <Link key={m.tmdb_id} href={`/movie/${m.tmdb_id}`}>
              <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl bg-surface-card ring-1 ring-surface-border">
                {posterUrl(m.poster_path) && <Image src={posterUrl(m.poster_path)!} alt={m.title} fill className="object-cover" sizes="16vw" />}
              </div>
              <p className="mt-2 line-clamp-1 text-sm text-white">{m.title}</p>
              <p className="text-xs text-muted">{releaseYear(m.release_date)}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

async function ListsTab({ userId, username, isOwnProfile }: { userId: string; username: string; isOwnProfile: boolean }) {
  const supabase = createClient();
  let query = supabase.from("lists").select("*, profiles(username), list_items(count), posters:list_items(position, movies(poster_path))").eq("user_id", userId).order("updated_at", { ascending: false });
  if (!isOwnProfile) query = query.eq("visibility", "public");
  const { data } = await query;

  const lists: ListCardData[] = (data ?? []).map((l: any) => ({
    id: l.id,
    name: l.name,
    description: l.description,
    visibility: l.visibility,
    coverImageUrl: l.cover_image_url,
    itemCount: l.list_items?.[0]?.count ?? 0,
    ownerUsername: username,
    posterPaths: listPosterPaths(l),
  }));

  if (lists.length === 0) return <EmptyState icon={ListVideo} title="No lists yet" />;
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {lists.map((l) => (
        <ListCard key={l.id} list={l} />
      ))}
    </div>
  );
}

async function StatsTab({ userId }: { userId: string }) {
  const supabase = createClient();
  const profile = await computeTasteProfile(supabase, userId);

  if (profile.ratingCount === 0) {
    return <EmptyState icon={Star} title="Rate some movies to see your taste profile" />;
  }

  return (
    <div className="max-w-md space-y-4">
      <p className="text-sm text-muted">Based on {profile.ratingCount} rated movie{profile.ratingCount === 1 ? "" : "s"}</p>
      {profile.genrePercentages.map(({ genre, percent }) => (
        <div key={genre}>
          <div className="mb-1 flex justify-between text-sm">
            <span className="font-medium text-white">{genre}</span>
            <span className="text-muted">{percent}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-card">
            <div className="h-full rounded-full bg-accent" style={{ width: `${percent}%` }} />
          </div>
        </div>
      ))}
      {profile.favoriteDirectorIds[0] && (
        <p className="text-sm text-muted">
          Favorite director signal: <span className="text-white">{profile.favoriteDirectorIds[0].name}</span>
        </p>
      )}
      {profile.favoriteActorIds[0] && (
        <p className="text-sm text-muted">
          Favorite actor signal: <span className="text-white">{profile.favoriteActorIds[0].name}</span>
        </p>
      )}
    </div>
  );
}
