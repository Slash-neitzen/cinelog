"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { UserAvatar } from "./user-avatar";
import type { Profile } from "@/types/database";

export function SettingsForm({ profile }: { profile: Profile }) {
  const [fullName, setFullName] = useState(profile.full_name);
  const [bio, setBio] = useState(profile.bio);
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ fullName, bio }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Couldn't update profile");
      toast("Profile updated", "success");
      router.refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Something went wrong", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-5">
      <div className="flex items-center gap-4">
        <UserAvatar src={profile.avatar_url} name={fullName || profile.username} size="lg" />
        <div>
          <p className="text-sm font-medium text-white">@{profile.username}</p>
          <p className="text-xs text-muted">Username can&apos;t be changed yet</p>
        </div>
      </div>
      <div>
        <label htmlFor="profile-full-name" className="mb-2 block text-[13px] font-medium text-white/80">Full name</label>
        <input
          id="profile-full-name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="w-full rounded-xl border border-white/10 bg-white/[0.04] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] px-3 py-2.5 text-sm text-white outline-none focus:border-accent"
        />
      </div>
      <div>
        <label htmlFor="profile-bio" className="mb-2 block text-[13px] font-medium text-white/80">Bio</label>
        <textarea
          id="profile-bio"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          rows={4}
          placeholder="Tell other members about yourself..."
          className="w-full resize-none rounded-xl border border-white/10 bg-white/[0.04] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] px-3 py-2.5 text-sm text-white outline-none placeholder:text-muted-foreground focus:border-accent"
        />
      </div>
      <button
        type="submit"
        disabled={submitting}
        className="flex items-center gap-2 glass-accent rounded-full px-5 py-2.5 text-sm font-semibold text-white transition disabled:opacity-60"
      >
        {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
        Save changes
      </button>
    </form>
  );
}
