import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Lock, Globe } from "lucide-react";
import { getSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { ListDetailView, type ListMovie } from "@/components/lists/list-detail-view";
import { UserAvatar } from "@/components/profile/user-avatar";
import Link from "next/link";
import { ListOwnerActions } from "@/components/lists/list-owner-actions";

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  // Row-level security hides other people's private lists, so they fall back to a neutral title.
  const supabase = createClient();
  const { data } = await supabase.from("lists").select("name").eq("id", params.id).maybeSingle();
  return { title: data?.name ?? "List" };
}

export default async function ListDetailPage({ params }: { params: { id: string } }) {
  const supabase = createClient();
  const session = await getSession().catch(() => null);

  const { data: list } = await supabase
    .from("lists")
    .select("*, profiles(username, full_name, avatar_url), list_items(movie_id, position, movies(*))")
    .eq("id", params.id)
    .single();

  if (!list) notFound();
  if (list.visibility === "private" && list.user_id !== session?.userId) notFound();

  const items: ListMovie[] = (list.list_items ?? [])
    .sort((a: any, b: any) => a.position - b.position)
    .map((item: any) => {
      const movie = Array.isArray(item.movies) ? item.movies[0] : item.movies;
      if (!movie) return null;
      return { id: movie.tmdb_id, title: movie.title, poster_path: movie.poster_path, release_date: movie.release_date };
    })
    .filter((m: ListMovie | null): m is ListMovie => m !== null);

  const isOwner = session?.userId === list.user_id;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <h1 className="text-[28px] font-semibold leading-tight text-white sm:text-[32px]">{list.name}</h1>
            {list.visibility === "private" ? (
              <Lock className="h-4 w-4 text-muted" />
            ) : (
              <Globe className="h-4 w-4 text-muted" />
            )}
          </div>
          {list.description && <p className="text-sm text-muted">{list.description}</p>}
          <Link href={`/profile/${list.profiles?.username}`} className="mt-3 flex items-center gap-2">
            <UserAvatar src={list.profiles?.avatar_url} name={list.profiles?.full_name || list.profiles?.username} size="xs" />
            <span className="text-sm text-muted hover:text-white">by @{list.profiles?.username}</span>
          </Link>
        </div>
        {isOwner && (
          <ListOwnerActions listId={list.id} name={list.name} description={list.description ?? ""} visibility={list.visibility} />
        )}
      </div>

      <ListDetailView listId={list.id} initialItems={items} isOwner={isOwner} />
    </div>
  );
}
