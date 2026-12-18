"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils/cn";
import { RecommendationSection } from "@/components/recommendations/recommendation-section";
import { MoodSelector } from "@/components/recommendations/mood-selector";
import { AIChat } from "@/components/recommendations/ai-chat";
import { createClient } from "@/lib/supabase/client";

const TABS = [
  { key: "for_you", label: "For you" },
  { key: "similar_taste", label: "Similar taste" },
  { key: "mood", label: "By mood" },
  { key: "taste", label: "Your taste" },
  { key: "hidden_gems", label: "Hidden gems" },
  { key: "new_releases", label: "New releases" },
  { key: "ai", label: "Ask" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export default function RecommendationsPage() {
  const [tab, setTab] = useState<TabKey>("for_you");
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => setIsAuthenticated(!!data.user));
  }, []);

  return (
    <div>
      <h1 className="text-[28px] font-semibold leading-tight text-white sm:text-[32px]">For you</h1>
      <p className="mt-1 text-sm text-muted">Picks built from your ratings, your watch history and the genres you come back to.</p>

      <div role="tablist" className="scrollbar-none mt-6 flex gap-6 overflow-x-auto border-b border-white/[0.07]">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "-mb-px whitespace-nowrap border-b-2 py-3 text-sm font-medium transition-colors",
              tab === t.key ? "border-accent text-white" : "border-transparent text-white/50 hover:text-white"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="py-6">
        {isAuthenticated === null ? null : (
          <>
            {tab === "mood" && <MoodSelector isAuthenticated={isAuthenticated} />}
            {tab === "ai" && <AIChat isAuthenticated={Boolean(isAuthenticated)} />}
            {tab === "for_you" && <RecommendationSection mode="for_you" isAuthenticated={isAuthenticated} />}
            {tab === "similar_taste" && <RecommendationSection mode="similar_taste" isAuthenticated={isAuthenticated} />}
            {tab === "taste" && <RecommendationSection mode="taste" isAuthenticated={isAuthenticated} />}
            {tab === "hidden_gems" && <RecommendationSection mode="hidden_gems" isAuthenticated={isAuthenticated} />}
            {tab === "new_releases" && <RecommendationSection mode="new_releases" isAuthenticated={isAuthenticated} />}
          </>
        )}
      </div>
    </div>
  );
}
