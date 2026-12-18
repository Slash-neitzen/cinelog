import Image from "next/image";
import { UserRound } from "lucide-react";
import { profileUrl } from "@/lib/tmdb/images";
import type { TMDBCastMember } from "@/types/tmdb";

export function CastCarousel({ cast }: { cast: TMDBCastMember[] }) {
  if (cast.length === 0) return <p className="text-sm text-muted">No cast information available.</p>;
  return (
    <div className="scrollbar-none flex gap-4 overflow-x-auto pb-2">
      {cast.slice(0, 20).map((member) => {
        const photo = profileUrl(member.profile_path, "w185");
        return (
          <div key={member.id} className="w-28 shrink-0 text-center">
            <div className="mx-auto h-28 w-28 overflow-hidden rounded-full bg-surface-card ring-1 ring-surface-border">
              {photo ? (
                <Image src={photo} alt={member.name} width={112} height={112} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <UserRound className="h-8 w-8 text-muted" />
                </div>
              )}
            </div>
            <p className="mt-2 line-clamp-1 text-sm font-medium text-white">{member.name}</p>
            <p className="line-clamp-1 text-xs text-muted">{member.character}</p>
          </div>
        );
      })}
    </div>
  );
}
