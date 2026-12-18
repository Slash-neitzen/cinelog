import Link from "next/link";
import { Plus, ListVideo } from "lucide-react";
import { getSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { ListCard, listPosterPaths, type ListCardData } from "@/components/lists/list-card";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata = { title: "Lists" };

function mapLists(rows: any[]): ListCardData[] {
  return rows.map((l) => ({
    id: l.id,
    name: l.name,
    description: l.description,
    visibility: l.visibility,
    coverImageUrl: l.cover_image_url,
    itemCount: Array.isArray(l.list_items) ? l.list_items[0]?.count ?? 0 : 0,
    ownerUsername: l.profiles?.username ?? "unknown",
    posterPaths: listPosterPaths(l),
  }));
}

export default async function ListsPage() {
  const session = await getSession().catch(() => null);
  const supabase = createClient();

  const [{ data: publicLists }, myListsRes] = await Promise.all([
    supabase
      .from("lists")
      .select("*, profiles(username), list_items(count), posters:list_items(position, movies(poster_path))")
      .eq("visibility", "public")
      .order("updated_at", { ascending: false })
      .limit(24),
    session
      ? supabase.from("lists").select("*, profiles(username), list_items(count), posters:list_items(position, movies(poster_path))").eq("user_id", session.userId).order("updated_at", { ascending: false })
      : Promise.resolve({ data: [] as any[] }),
  ]);

  const myLists = mapLists(myListsRes.data ?? []);
  const discoverLists = mapLists(publicLists ?? []);

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-[28px] font-semibold leading-tight text-white sm:text-[32px]">Lists</h1>
        {session && (
          <Link href="/lists/new" className="flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-dim">
            <Plus className="h-4 w-4" /> New list
          </Link>
        )}
      </div>

      {session && (
        <section className="mt-8">
          <h2 className="mb-3 text-[11px] font-medium uppercase tracking-[0.14em] text-white/40">Your lists</h2>
          {myLists.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {myLists.map((l) => (
                <ListCard key={l.id} list={l} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={ListVideo}
              title="You haven't made any lists yet"
              description="Group movies around a theme -- favorites, directors, moods, anything."
              action={
                <Link href="/lists/new" className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-dim">
                  Create your first list
                </Link>
              }
            />
          )}
        </section>
      )}

      <section className="mt-10">
        <h2 className="mb-3 text-[11px] font-medium uppercase tracking-[0.14em] text-white/40">Public lists</h2>
        {discoverLists.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {discoverLists.map((l) => (
              <ListCard key={l.id} list={l} />
            ))}
          </div>
        ) : (
          <EmptyState icon={ListVideo} title="No public lists yet" description="Be the first to publish one." />
        )}
      </section>
    </div>
  );
}
