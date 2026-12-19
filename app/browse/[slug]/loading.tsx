export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl animate-pulse" aria-busy="true" aria-label="Loading chart">
      <div className="h-3 w-20 rounded bg-white/[0.06]" />
      <div className="mt-4 h-8 w-72 max-w-full rounded-lg bg-white/[0.08]" />
      <div className="mt-3 h-4 w-96 max-w-full rounded bg-white/[0.05]" />
      <div className="mt-9 grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7">
        {Array.from({ length: 14 }, (_, i) => (
          <div key={i} className="aspect-[2/3] rounded-xl bg-white/[0.05]" />
        ))}
      </div>
    </div>
  );
}
