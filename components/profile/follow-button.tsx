"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, UserPlus, UserCheck } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils/cn";

export function FollowButton({
  targetUserId,
  initialFollowing,
  isAuthenticated,
}: {
  targetUserId: string;
  initialFollowing: boolean;
  isAuthenticated: boolean;
}) {
  const [following, setFollowing] = useState(initialFollowing);
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();
  const router = useRouter();

  function toggle() {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    const next = !following;
    setFollowing(next);
    startTransition(async () => {
      try {
        const res = await fetch("/api/follows", {
          method: next ? "POST" : "DELETE",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ followingId: targetUserId }),
        });
        if (!res.ok) throw new Error();
        router.refresh();
      } catch {
        setFollowing(!next);
        toast(next ? "Couldn't follow. Please try again." : "Couldn't unfollow. Please try again.", "error");
      }
    });
  }

  return (
    <button
      onClick={toggle}
      disabled={isPending}
      className={cn(
        "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition",
        following ? "bg-surface-card text-white hover:bg-surface-border" : "bg-accent text-white hover:bg-accent-bright"
      )}
    >
      {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : following ? <UserCheck className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
      {following ? "Following" : "Follow"}
    </button>
  );
}
