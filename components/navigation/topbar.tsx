import Link from "next/link";
import { Bell } from "lucide-react";
import { SearchBar } from "./search-bar";
import { BrandLogo } from "@/components/brand/brand-logo";
import { UserMenu } from "./user-menu";
import { BrowseBar } from "./browse-bar";
import type { Profile } from "@/types/database";

export function Topbar({ profile }: { profile: Profile | null }) {
  return (
    <>
    <header className="pt-safe glass sticky top-0 z-30 !rounded-none !border-x-0 !border-t-0 !shadow-none">
      <div className="flex h-14 items-center gap-3 px-4 sm:gap-4 sm:px-6 lg:px-10">
      {/* The sidebar shows the logo on large screens. */}
      <Link href="/" aria-label="CineLog home" className="shrink-0 lg:hidden">
        <BrandLogo size="sm" showText={false} className="sm:hidden" />
        <BrandLogo size="sm" className="hidden sm:inline-flex" />
      </Link>
      <div className="min-w-0 max-w-lg flex-1">
        <SearchBar />
      </div>
      <div className="ml-auto flex items-center gap-2">
        {profile && (
          <Link href="/activity" aria-label="Activity" className="flex h-9 w-9 items-center justify-center rounded-md text-white/55 transition hover:bg-white/[0.06] hover:text-white">
            <Bell className="h-[18px] w-[18px]" strokeWidth={1.8} />
          </Link>
        )}
        {profile ? (
          <UserMenu username={profile.username} avatarUrl={profile.avatar_url} fullName={profile.full_name} />
        ) : (
          <div className="flex items-center gap-2">
            <Link href="/login" className="hidden h-9 items-center whitespace-nowrap rounded-md px-3 text-sm font-medium text-white/70 transition hover:text-white sm:inline-flex">
              Log in
            </Link>
            <Link href="/signup" className="glass-accent inline-flex h-9 items-center whitespace-nowrap rounded-full px-4 text-sm font-semibold text-white">
              Sign up
            </Link>
          </div>
        )}
      </div>
      </div>
    </header>
    {/* A separate strip, pinned just under the header, so hiding it never changes the page's layout. */}
    <BrowseBar />
    </>
  );
}
