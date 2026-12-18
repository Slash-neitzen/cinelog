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
    <nav aria-label="Main" className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 lg:hidden">
      <div className="glass-thick mx-auto flex h-[62px] max-w-md items-stretch justify-around rounded-[22px] px-1.5">
        {items.map((item) => {
          const base = item.href.split("?")[0];
          const active = base === "/" ? pathname === "/" : pathname.startsWith(base.startsWith("/profile") ? "/profile" : base);
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn("relative my-1.5 flex flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 transition-colors", active && "bg-white/[0.1] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]")}
            >
              <Icon className={cn("h-[21px] w-[21px]", active ? "text-white" : "text-white/45")} strokeWidth={active ? 2.1 : 1.8} />
              <span className={cn("text-[10.5px]", active ? "font-medium text-white" : "text-white/45")}>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
