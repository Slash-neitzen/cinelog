import Image from "next/image";
import Link from "next/link";
import { BrandLogo } from "@/components/brand/brand-logo";
import { getTrending } from "@/lib/tmdb/movies";
import { posterUrl } from "@/lib/tmdb/images";

type Poster = { id: number; title: string; src: string };

async function trendingPosters(): Promise<Poster[]> {
  try {
    const { results } = await getTrending("week");
    return results
      .filter((m) => m.poster_path && !m.adult)
      .slice(0, 18)
      .map((m) => ({ id: m.id, title: m.title, src: posterUrl(m.poster_path, "w342")! }));
  } catch {
    return []; // No TMDB? The pages still work, just without the poster wall.
  }
}

/**
 * Layout for the log-in, sign-up and password pages: the form on the left and,
 * on large screens, a wall of this week's trending posters on the right. On
 * phones a faded strip of posters sits behind the logo instead.
 */
export async function AuthFrame({ children }: { children: React.ReactNode }) {
  const posters = await trendingPosters();
  const columns = [0, 1, 2].map((c) => posters.filter((_, i) => i % 3 === c));

  return (
    <div className="relative min-h-[100dvh] bg-background lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      {/* Phones and tablets: a quiet poster strip behind the header. */}
      {posters.length > 0 && (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-40 overflow-hidden lg:hidden">
          <div className="flex gap-2 opacity-25">
            {posters.slice(0, 8).map((p) => (
              <div key={p.id} className="relative aspect-[2/3] w-28 shrink-0 overflow-hidden rounded-md">
                <Image src={p.src} alt="" fill sizes="112px" className="object-cover" />
              </div>
            ))}
          </div>
          <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/80 to-background" />
        </div>
      )}

      <div className="relative z-10 flex min-h-[100dvh] flex-col px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))] sm:px-10">
        <header>
          <Link href="/" aria-label="CineLog home" className="inline-flex rounded-md">
            <BrandLogo size="md" />
          </Link>
        </header>
        <div className="flex flex-1 items-center py-10">
          <div className="mx-auto w-full max-w-[400px]">{children}</div>
        </div>
        <footer className="text-xs text-white/35">
          © {new Date().getFullYear()} CineLog · Movie data by{" "}
          <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer" className="underline-offset-2 hover:text-white/60 hover:underline">
            TMDB
          </a>
        </footer>
      </div>

      {/* Large screens: poster wall. */}
      <aside aria-hidden className="relative hidden overflow-hidden border-l border-white/[0.06] bg-surface lg:block">
        {posters.length > 0 && (
          <div className="absolute inset-0 grid grid-cols-3 gap-3 p-3 [mask-image:linear-gradient(to_bottom,black_55%,transparent)]">
            {columns.map((col, c) => (
              <div key={c} className={c === 1 ? "-mt-24 space-y-3" : c === 2 ? "-mt-10 space-y-3" : "space-y-3"}>
                {col.map((p) => (
                  <div key={p.id} className="relative aspect-[2/3] overflow-hidden rounded-lg bg-surface-card ring-1 ring-white/[0.06]">
                    <Image src={p.src} alt="" fill sizes="(min-width: 1024px) 17vw, 0px" className="object-cover" />
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/20 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-10 xl:p-14">
          <p className="max-w-md font-display text-4xl font-semibold leading-[1.05] tracking-tight text-white xl:text-5xl">
            Every film you love, <span className="text-brand">in one place.</span>
          </p>
          <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-white/55">
            Log what you watch, rate it, keep a watchlist, and get picks that actually fit your taste.
          </p>
        </div>
      </aside>
    </div>
  );
}
