import Link from "next/link";
import { Bell } from "lucide-react";
import { SearchBar } from "./search-bar";
import { UserMenu } from "./user-menu";
import type { Profile } from "@/types/database";

export function Topbar({ profile }: { profile: Profile | null }) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-surface-border bg-background/80 px-4 backdrop-blur sm:px-6">
      <div className="max-w-md flex-1">
        <SearchBar />
      </div>
      <div className="flex items-center gap-3">
        {profile && (
          <button aria-label="Notifications" className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-surface-card hover:text-white">
            <Bell className="h-4.5 w-4.5" />
          </button>
        )}
        {profile ? (
          <UserMenu username={profile.username} avatarUrl={profile.avatar_url} fullName={profile.full_name} />
        ) : (
          <div className="flex items-center gap-2">
            <Link href="/login" className="text-sm font-medium text-muted hover:text-white">
              Log in
            </Link>
            <Link href="/signup" className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-black hover:bg-accent-bright">
              Sign up
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
