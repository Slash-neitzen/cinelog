import Link from "next/link";
import { Bell } from "lucide-react";
import { SearchBar } from "./search-bar";
import { UserMenu } from "./user-menu";
import type { Profile } from "@/types/database";

export function Topbar({ profile }: { profile: Profile | null }) {
  return (
    <header className="pt-safe sticky top-0 z-30 border-b border-surface-border bg-background/80 backdrop-blur">
      <div className="flex h-16 items-center gap-3 px-4 sm:gap-4 sm:px-6">
      <div className="min-w-0 max-w-md flex-1">
        <SearchBar />
      </div>
      <div className="flex items-center gap-3">
        {profile && (
          <Link href="/activity" aria-label="Activity" className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-surface-card hover:text-white">
            <Bell className="h-[18px] w-[18px]" />
          </Link>
        )}
        {profile ? (
          <UserMenu username={profile.username} avatarUrl={profile.avatar_url} fullName={profile.full_name} />
        ) : (
          <div className="flex items-center gap-2">
            <Link href="/login" className="whitespace-nowrap text-sm font-medium text-muted hover:text-white">
              Log in
            </Link>
            <Link href="/signup" className="whitespace-nowrap rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-black hover:bg-accent-bright sm:px-4">
              Sign up
            </Link>
          </div>
        )}
      </div>
      </div>
    </header>
  );
}
