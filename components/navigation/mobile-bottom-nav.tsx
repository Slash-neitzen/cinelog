"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Home, ListVideo, Sparkles, UserRound } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export function MobileBottomNav({ username }: { username: string | null }) {
  const pathname = usePathname();
  const items = [
    { href: "/", label: "Home", icon: Home },
    { href: "/discover", label: "Search", icon: Compass },
    { href: "/recommendations", label: "For You", icon: Sparkles },
    { href: "/lists", label: "Lists", icon: ListVideo },
    { href: username ? `/profile/${username}` : "/login", label: "Profile", icon: UserRound },
  ];

  return (
    <nav aria-label="Main" className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-surface-border bg-surface/95 backdrop-blur lg:hidden">
      <div className="flex h-16 items-stretch justify-around">
      {items.map((item) => {
        const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href.split("?")[0]);
        const Icon = item.icon;
        return (
          <Link key={item.label} href={item.href} className="flex flex-1 flex-col items-center justify-center gap-1 px-1">
            <Icon className={cn("h-5 w-5", active ? "text-accent-bright" : "text-muted")} />
            <span className={cn("text-[10px]", active ? "text-accent-bright" : "text-muted")}>{item.label}</span>
          </Link>
        );
      })}
      </div>
    </nav>
  );
}
