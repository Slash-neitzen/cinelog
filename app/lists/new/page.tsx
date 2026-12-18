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
      <h1 className="text-2xl font-bold text-white">Create a new list</h1>
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="list-name" className="mb-1.5 block text-sm font-medium text-white">Name</label>
          <input
            id="list-name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Best Sci-Fi Movies"
            className="w-full rounded-lg border border-surface-border bg-surface-card px-3 py-2.5 text-sm text-white outline-none placeholder:text-muted-foreground focus:border-accent"
          />
        </div>
        <div>
          <label htmlFor="list-description" className="mb-1.5 block text-sm font-medium text-white">Description</label>
          <textarea
            id="list-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="What's this list about?"
            className="w-full resize-none rounded-lg border border-surface-border bg-surface-card px-3 py-2.5 text-sm text-white outline-none placeholder:text-muted-foreground focus:border-accent"
          />
        </div>
        <div>
          <p className="mb-1.5 block text-sm font-medium text-white">Visibility</p>
          <div className="flex gap-2">
            {(["public", "private"] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setVisibility(v)}
                className={`flex-1 rounded-lg border px-4 py-2.5 text-sm font-medium capitalize ${
                  visibility === v ? "border-accent bg-accent-muted text-accent-bright" : "border-surface-border text-muted"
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
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent py-2.5 text-sm font-semibold text-white transition hover:bg-accent-bright disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Create list
        </button>
      </form>
    </div>
  );
}
