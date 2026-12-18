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
      <button onClick={() => setOpen((v) => !v)} aria-label="Account menu" aria-expanded={open} className="block">
        <UserAvatar src={avatarUrl} name={fullName || username} size="sm" />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-48 rounded-xl border border-surface-border bg-surface-card p-1.5 shadow-card">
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
              className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-white hover:bg-surface"
            >
              <Icon className="h-4 w-4" /> {label}
            </Link>
          ))}
          <button
            onClick={signOut}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-400 hover:bg-surface"
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}
