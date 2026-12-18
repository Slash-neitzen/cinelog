import { redirect } from "next/navigation";
import { Users } from "lucide-react";
import { getSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getActivityFeed } from "@/lib/social/activity";
import { ActivityCard } from "@/components/profile/activity-card";
import { EmptyState } from "@/components/ui/empty-state";
import Link from "next/link";

export const metadata = { title: "Activity" };

export default async function ActivityPage() {
  const session = await getSession();
  if (!session) redirect("/login?redirectTo=/activity");

  const supabase = createClient();
  const { data: follows } = await supabase.from("follows").select("following_id").eq("follower_id", session.userId);
  const followingIds = (follows ?? []).map((f) => f.following_id);

  const [friendActivity, myActivity] = await Promise.all([
    getActivityFeed(supabase, followingIds, 30),
    getActivityFeed(supabase, [session.userId], 15),
  ]);

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-[28px] font-semibold leading-tight text-white sm:text-[32px]">Activity</h1>

      <section className="mt-6">
        <h2 className="mb-3 text-[11px] font-medium uppercase tracking-[0.14em] text-white/40">Following</h2>
        {friendActivity.length > 0 ? (
          <div className="space-y-3">
            {friendActivity.map((e) => (
              <ActivityCard key={e.id} event={e} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Users}
            title="Nothing here yet"
            description="Follow other members to see their activity."
            action={
              <Link href="/discover" className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-dim">
                Discover people via movies
              </Link>
            }
          />
        )}
      </section>

      <section className="mt-10">
        <h2 className="mb-3 text-[11px] font-medium uppercase tracking-[0.14em] text-white/40">Your activity</h2>
        {myActivity.length > 0 ? (
          <div className="space-y-3">
            {myActivity.map((e) => (
              <ActivityCard key={e.id} event={e} />
            ))}
          </div>
        ) : (
          <EmptyState icon={Users} title="No activity yet" description="Log or rate a movie to see it appear here." />
        )}
      </section>
    </div>
  );
}
