"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Bookmark, Compass, Home, ListVideo, Popcorn, Settings, UserRound } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { BrandLogo } from "@/components/brand/brand-logo";

const SECTIONS = [
  {
    label: "Browse",
    items: [
      { href: "/", label: "Home", icon: Home },
      { href: "/discover", label: "Discover", icon: Compass },
      { href: "/recommendations", label: "For you", icon: Popcorn },
    ],
  },
  {
    label: "Library",
    items: [
      { href: "/watchlist", label: "Watchlist", icon: Bookmark },
      { href: "/lists", label: "Lists", icon: ListVideo },
      { href: "/activity", label: "Activity", icon: Activity },
    ],
  },
];

function NavLink({ href, label, icon: Icon, active }: { href: string; label: string; icon: typeof Home; active: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex h-9 items-center gap-3 rounded-lg px-3 text-sm transition-colors",
        active ? "bg-white/[0.09] font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]" : "text-white/55 hover:bg-white/[0.05] hover:text-white"
      )}
    >
      {active && <span aria-hidden className="absolute left-0 top-2 h-5 w-[3px] rounded-r bg-accent" />}
      <Icon className={cn("h-[17px] w-[17px]", active ? "text-white" : "text-white/45 group-hover:text-white/80")} strokeWidth={1.8} />
      {label}
    </Link>
  );
}

export function Sidebar({ username }: { username: string | null }) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 p-3 lg:block">
      <div className="glass flex h-full flex-col rounded-2xl px-4 pb-4 pt-5">
      <Link href="/" aria-label="CineLog home" className="mb-8 flex h-8 items-center rounded-md px-3">
        <BrandLogo />
      </Link>
      <nav aria-label="Main" className="flex flex-1 flex-col gap-7">
        {SECTIONS.map((section) => (
          <div key={section.label}>
            <p className="mb-1.5 px-3 text-[11px] font-medium uppercase tracking-[0.14em] text-white/30">{section.label}</p>
            <div className="flex flex-col gap-0.5">
              {section.items.map((item) => (
                <NavLink key={item.href} {...item} active={isActive(item.href)} />
              ))}
              {section.label === "Library" && username && (
                <NavLink href={`/profile/${username}`} label="Profile" icon={UserRound} active={pathname.startsWith("/profile")} />
              )}
            </div>
          </div>
        ))}
      </nav>
      {username ? (
        <NavLink href="/settings" label="Settings" icon={Settings} active={pathname.startsWith("/settings")} />
      ) : (
        <div className="glass-panel rounded-xl p-4">
          <p className="text-sm font-medium text-white">Keep a film diary</p>
          <p className="mt-1 text-[13px] leading-snug text-white/50">Log, rate and save movies to your watchlist.</p>
          <Link href="/signup" className="mt-3 inline-flex h-8 items-center rounded-md bg-white px-3 text-[13px] font-semibold text-black transition hover:bg-white/85">
            Create account
          </Link>
        </div>
      )}
      </div>
    </aside>
  );
}
