"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Home, ListVideo, Popcorn, UserRound } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export function MobileBottomNav({ username }: { username: string | null }) {
  const pathname = usePathname();
  const items = [
    { href: "/", label: "Home", icon: Home },
    { href: "/discover", label: "Discover", icon: Compass },
    { href: "/recommendations", label: "For you", icon: Popcorn },
    { href: "/lists", label: "Lists", icon: ListVideo },
    { href: username ? `/profile/${username}` : "/login", label: username ? "Profile" : "Log in", icon: UserRound },
  ];

  return (
    <nav aria-label="Main" className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.07] bg-background/90 backdrop-blur-xl lg:hidden">
      <div className="mx-auto flex h-[60px] max-w-lg items-stretch justify-around">
        {items.map((item) => {
          const base = item.href.split("?")[0];
          const active = base === "/" ? pathname === "/" : pathname.startsWith(base.startsWith("/profile") ? "/profile" : base);
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className="relative flex flex-1 flex-col items-center justify-center gap-1 px-1"
            >
              {active && <span aria-hidden className="absolute top-0 h-[2px] w-8 rounded-b bg-accent" />}
              <Icon className={cn("h-[21px] w-[21px]", active ? "text-white" : "text-white/45")} strokeWidth={active ? 2.1 : 1.8} />
              <span className={cn("text-[10.5px]", active ? "font-medium text-white" : "text-white/45")}>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
