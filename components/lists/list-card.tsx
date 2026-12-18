import Link from "next/link";
import Image from "next/image";
import { Lock, ListVideo } from "lucide-react";
import { posterUrl } from "@/lib/tmdb/images";

export interface ListCardData {
  id: string;
  name: string;
  description: string;
  visibility: "public" | "private";
  coverImageUrl: string | null;
  itemCount: number;
  ownerUsername: string;
  /** First few posters in the list, used when there is no cover image. */
  posterPaths?: string[];
}

/** Pulls up to four poster paths, in list order, from a `posters:list_items(position, movies(poster_path))` embed. */
export function listPosterPaths(row: { posters?: { position: number; movies: { poster_path: string | null } | { poster_path: string | null }[] | null }[] }): string[] {
  return (row.posters ?? [])
    .slice()
    .sort((a, b) => a.position - b.position)
    .map((p) => (Array.isArray(p.movies) ? p.movies[0]?.poster_path : p.movies?.poster_path) ?? null)
    .filter((p): p is string => !!p)
    .slice(0, 4);
}

export function ListCard({ list }: { list: ListCardData }) {
  return (
    <Link href={`/lists/${list.id}`} className="group block overflow-hidden rounded-lg border border-white/[0.07] bg-surface-card/60 transition hover:border-white/25">
      <div className="relative h-36 w-full overflow-hidden bg-surface-card">
        {list.coverImageUrl ? (
          <Image src={posterUrl(list.coverImageUrl, "w500") ?? list.coverImageUrl} alt="" fill sizes="(min-width: 1024px) 33vw, 100vw" className="object-cover" />
        ) : list.posterPaths?.length ? (
          <div className="grid h-full grid-cols-4 gap-px bg-background">
            {Array.from({ length: 4 }, (_, i) => list.posterPaths![i]).map((path, i) => (
              <div key={i} className="relative h-full bg-surface-card">
                {path && <Image src={posterUrl(path, "w185")!} alt="" fill sizes="120px" className="object-cover" />}
              </div>
            ))}
          </div>
        ) : (
          <div className="flex h-full items-center justify-center">
            <ListVideo className="h-7 w-7 text-white/25" strokeWidth={1.6} />
          </div>
        )}
        {list.visibility === "private" && (
          <div className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded bg-black/70">
            <Lock className="h-3 w-3 text-white" />
          </div>
        )}
      </div>
      <div className="p-4">
        <h3 className="line-clamp-1 font-semibold text-white">{list.name}</h3>
        {list.description && <p className="mt-1 line-clamp-2 text-sm text-muted">{list.description}</p>}
        <p className="mt-2 text-xs text-muted-foreground">
          {list.itemCount} film{list.itemCount === 1 ? "" : "s"} &middot; @{list.ownerUsername}
        </p>
      </div>
    </Link>
  );
}
