import Image from "next/image";
import { Tv } from "lucide-react";
import type { TMDBWatchProviderRegion } from "@/types/tmdb";
import { EmptyState } from "@/components/ui/empty-state";

function ProviderRow({ label, providers }: { label: string; providers?: { provider_id: number; provider_name: string; logo_path: string }[] }) {
  if (!providers || providers.length === 0) return null;
  return (
    <div className="mb-4">
      <p className="mb-2 text-sm font-semibold text-white">{label}</p>
      <div className="flex flex-wrap gap-3">
        {providers.map((p) => (
          <div key={p.provider_id} className="flex items-center gap-2 rounded-lg border border-surface-border bg-surface-card px-3 py-2">
            <div className="relative h-6 w-6 overflow-hidden rounded">
              <Image src={`https://image.tmdb.org/t/p/w45${p.logo_path}`} alt={p.provider_name} fill className="object-cover" />
            </div>
            <span className="text-xs text-white">{p.provider_name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function WhereToWatch({ region }: { region: TMDBWatchProviderRegion | undefined }) {
  if (!region || (!region.flatrate?.length && !region.rent?.length && !region.buy?.length)) {
    return (
      <EmptyState
        icon={Tv}
        title="Streaming availability unavailable"
        description="TMDB doesn't have verified streaming data for this title in your region."
      />
    );
  }
  return (
    <div>
      <ProviderRow label="Stream" providers={region.flatrate} />
      <ProviderRow label="Rent" providers={region.rent} />
      <ProviderRow label="Buy" providers={region.buy} />
      {region.link && (
        <a href={region.link} target="_blank" rel="noreferrer" className="text-xs text-white/55 underline-offset-4 hover:text-white hover:underline">
          View all options on TMDB &rarr;
        </a>
      )}
      <p className="mt-3 text-xs text-muted-foreground">Streaming data provided by TMDB / JustWatch and may vary by region.</p>
    </div>
  );
}
