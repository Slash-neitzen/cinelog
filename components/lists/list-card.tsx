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
}

export function ListCard({ list }: { list: ListCardData }) {
  return (
    <Link href={`/lists/${list.id}`} className="group block overflow-hidden rounded-xl border border-surface-border bg-surface-card/60 transition hover:border-accent/40">
      <div className="relative h-32 w-full bg-surface-card">
        {list.coverImageUrl ? (
          <Image src={posterUrl(list.coverImageUrl, "w500") ?? list.coverImageUrl} alt={list.name} fill className="object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center">
            <ListVideo className="h-8 w-8 text-muted" />
          </div>
        )}
        {list.visibility === "private" && (
          <div className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-black/70">
            <Lock className="h-3 w-3 text-white" />
          </div>
        )}
      </div>
      <div className="p-4">
        <h3 className="line-clamp-1 font-semibold text-white group-hover:text-accent-bright">{list.name}</h3>
        {list.description && <p className="mt-1 line-clamp-2 text-sm text-muted">{list.description}</p>}
        <p className="mt-2 text-xs text-muted-foreground">
          {list.itemCount} movie{list.itemCount === 1 ? "" : "s"} &middot; by @{list.ownerUsername}
        </p>
      </div>
    </Link>
  );
}
