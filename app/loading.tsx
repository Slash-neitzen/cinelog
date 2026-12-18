import { MovieGridSkeleton } from "@/components/ui/loading-skeleton";

export default function Loading() {
  return (
    <div>
      <div className="mb-6 h-6 w-40 animate-pulse rounded bg-surface-card" />
      <MovieGridSkeleton />
    </div>
  );
}
