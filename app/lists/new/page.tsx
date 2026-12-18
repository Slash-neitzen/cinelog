"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/toast";

export default function NewListPage() {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/lists", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, description, visibility }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Couldn't create list");
      const data = await res.json();
      router.push(`/lists/${data.list.id}`);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Something went wrong", "error");
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="text-[28px] font-semibold leading-tight text-white sm:text-[32px]">Create a new list</h1>
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="list-name" className="mb-2 block text-[13px] font-medium text-white/80">Name</label>
          <input
            id="list-name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Best Sci-Fi Movies"
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] px-3 py-2.5 text-sm text-white outline-none placeholder:text-muted-foreground focus:border-accent"
          />
        </div>
        <div>
          <label htmlFor="list-description" className="mb-2 block text-[13px] font-medium text-white/80">Description</label>
          <textarea
            id="list-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="What's this list about?"
            className="w-full resize-none rounded-xl border border-white/10 bg-white/[0.04] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] px-3 py-2.5 text-sm text-white outline-none placeholder:text-muted-foreground focus:border-accent"
          />
        </div>
        <div>
          <p className="mb-2 block text-[13px] font-medium text-white/80">Visibility</p>
          <div className="flex gap-2">
            {(["public", "private"] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setVisibility(v)}
                className={`flex-1 rounded-lg border px-4 py-2.5 text-sm font-medium capitalize ${
                  visibility === v ? "border-white bg-white text-black" : "border-surface-border text-muted"
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 glass-accent rounded-full py-2.5 text-sm font-semibold text-white transition disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Create list
        </button>
      </form>
    </div>
  );
}
