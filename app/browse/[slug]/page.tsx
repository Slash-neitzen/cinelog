import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight, Film, WifiOff } from "lucide-react";
import { MovieCard } from "@/components/movie/movie-card";
import { EmptyState } from "@/components/ui/empty-state";
import { getChart } from "@/lib/browse/charts";
import { fetchChartPage } from "@/lib/browse/fetch-chart";
import { cn } from "@/lib/utils/cn";

export const revalidate = 3600;

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const chart = getChart(params.slug);
  return chart ? { title: chart.title, description: chart.description } : { title: "Not found" };
}

export default async function ChartPage({ params, searchParams }: { params: { slug: string }; searchParams: { page?: string } }) {
  const chart = getChart(params.slug);
  if (!chart) notFound();

  const requested = Math.max(1, Math.floor(Number(searchParams.page) || 1));
  const page = await fetchChartPage(chart, requested).catch(() => null);

  return (
    <div className="mx-auto max-w-7xl">
      <Link href="/browse" className="text-[13px] text-white/45 transition hover:text-white">
        ← All charts
      </Link>
      <h1 className="mt-3 text-[28px] font-semibold leading-tight text-white sm:text-[32px]">{chart.title}</h1>
      <p className="mt-2 max-w-2xl text-sm text-white/55">{chart.description}</p>
      {chart.note && <p className="mt-1.5 max-w-2xl text-xs text-white/40">{chart.note}</p>}

      {!page ? (
        <div className="mt-8">
          <EmptyState icon={WifiOff} title="Couldn't load this chart" description="TMDB didn't respond. Try again in a moment." />
        </div>
      ) : page.movies.length === 0 ? (
        <div className="mt-8">
          <EmptyState icon={Film} title="Nothing here yet" description="No films match this chart right now." />
        </div>
      ) : (
        <>
          <p className="mt-6 text-[11px] font-medium uppercase tracking-[0.14em] text-white/40">
            {page.startRank}–{page.startRank + page.movies.length - 1} of {page.total}
          </p>
          <ol className="mt-3 grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7">
            {page.movies.map((movie, i) => (
              <li key={movie.id} className="relative">
                <span className="glass absolute left-1.5 top-1.5 z-10 flex h-7 min-w-7 items-center justify-center rounded-full px-2 text-xs font-semibold tabular-nums text-white">
                  {page.startRank + i}
                </span>
                <MovieCard movie={movie} priority={i < 6} />
              </li>
            ))}
          </ol>
          {page.pages > 1 && <Pager slug={chart.slug} current={Math.min(requested, page.pages)} pages={page.pages} />}
        </>
      )}
    </div>
  );
}

function Pager({ slug, current, pages }: { slug: string; current: number; pages: number }) {
  const href = (p: number) => (p === 1 ? `/browse/${slug}` : `/browse/${slug}?page=${p}`);
  const btn = "glass glass-interactive flex h-10 min-w-10 items-center justify-center rounded-full px-3 text-sm font-medium text-white";
  return (
    <nav aria-label="Chart pages" className="mt-10 flex flex-wrap items-center justify-center gap-2">
      {current > 1 && (
        <Link href={href(current - 1)} className={btn} aria-label="Previous page">
          <ChevronLeft className="h-4 w-4" />
        </Link>
      )}
      {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
        <Link key={p} href={href(p)} aria-current={p === current ? "page" : undefined} className={cn(btn, p === current && "glass-accent")}>
          {p}
        </Link>
      ))}
      {current < pages && (
        <Link href={href(current + 1)} className={btn} aria-label="Next page">
          <ChevronRight className="h-4 w-4" />
        </Link>
      )}
    </nav>
  );
}
