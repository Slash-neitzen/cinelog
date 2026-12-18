"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Activity, Bookmark, LogOut, Settings, UserRound } from "lucide-react";
import { UserAvatar } from "@/components/profile/user-avatar";
import { createClient } from "@/lib/supabase/client";

export function UserMenu({ username, avatarUrl, fullName }: { username: string; avatarUrl: string | null; fullName: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    // pointerdown (not mousedown) so taps on iPhone/iPad also close the menu.
    function onClick(e: PointerEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onClick);
    return () => document.removeEventListener("pointerdown", onClick);
  }, []);

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((v) => !v)} aria-label="Account menu" aria-expanded={open} className="block rounded-full ring-1 ring-white/10 transition hover:ring-white/30">
        <UserAvatar src={avatarUrl} name={fullName || username} size="sm" />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-56 rounded-lg border border-white/[0.08] bg-[#14161b] p-1.5 shadow-[0_16px_48px_-12px_rgba(0,0,0,0.7)]">
          <div className="mb-1 border-b border-white/[0.06] px-3 pb-2.5 pt-1.5">
            <p className="truncate text-sm font-medium text-white">{fullName || username}</p>
            <p className="truncate text-xs text-white/45">@{username}</p>
          </div>
          {[
            { href: `/profile/${username}`, label: "Profile", icon: UserRound },
            { href: "/watchlist", label: "Watchlist", icon: Bookmark },
            { href: "/activity", label: "Activity", icon: Activity },
            { href: "/settings", label: "Settings", icon: Settings },
          ].map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-white/80 hover:bg-white/[0.05] hover:text-white"
            >
              <Icon className="h-4 w-4 text-white/45" strokeWidth={1.8} /> {label}
            </Link>
          ))}
          <button
            onClick={signOut}
            className="mt-1 flex w-full items-center gap-2.5 rounded-md border-t border-white/[0.06] px-3 py-2 text-left text-sm text-white/60 hover:bg-white/[0.05] hover:text-white"
          >
            <LogOut className="h-4 w-4 text-white/45" strokeWidth={1.8} /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}
