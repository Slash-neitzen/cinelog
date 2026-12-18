"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Clapperboard, Compass, Home, ListVideo, Sparkles, Activity, UserRound, Bookmark } from "lucide-react";
import { cn } from "@/lib/utils/cn";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/recommendations", label: "Recommendations", icon: Sparkles },
  { href: "/watchlist", label: "Watchlist", icon: Bookmark },
  { href: "/lists", label: "Lists", icon: ListVideo },
  { href: "/activity", label: "Activity", icon: Activity },
];

export function Sidebar({ username }: { username: string | null }) {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-surface-border bg-surface/60 px-4 py-6 md:flex">
      <Link href="/" className="mb-8 flex items-center gap-2 px-2">
        <Clapperboard className="h-6 w-6 text-accent" />
        <span className="text-lg font-bold tracking-tight text-white">CineLog</span>
      </Link>
      <nav className="flex flex-1 flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition",
                active ? "bg-accent-muted text-accent-bright" : "text-muted hover:bg-surface-card hover:text-white"
              )}
            >
              <Icon className="h-4.5 w-4.5 h-[18px] w-[18px]" />
              {item.label}
            </Link>
          );
        })}
        {username && (
          <Link
            href={`/profile/${username}`}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition",
              pathname.startsWith("/profile") ? "bg-accent-muted text-accent-bright" : "text-muted hover:bg-surface-card hover:text-white"
            )}
          >
            <UserRound className="h-[18px] w-[18px]" />
            Profile
          </Link>
        )}
      </nav>
      <div className="rounded-xl border border-surface-border bg-surface-card p-4">
        <p className="text-xs font-semibold text-accent-bright">Good movies.</p>
        <p className="text-xs text-muted">Better people.</p>
      </div>
    </aside>
  );
}
