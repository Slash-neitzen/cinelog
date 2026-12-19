"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils/cn";

const inputClass =
  "w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-[16px] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] outline-none placeholder:text-white/30 focus:border-white/30 sm:text-sm";
const ghostButton = "glass glass-interactive inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-[13px] font-medium text-white";

/** Edit and delete controls, shown only to the list's owner. */
export function ListOwnerActions({
  listId,
  name,
  description,
  visibility,
}: {
  listId: string;
  name: string;
  description: string;
  visibility: "public" | "private";
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ name, description, visibility });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/lists/${listId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: form.name.trim(), description: form.description, visibility: form.visibility }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "Couldn't save the list");
      toast("List updated", "success");
      setEditing(false);
      router.refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Couldn't save the list", "error");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      const res = await fetch(`/api/lists/${listId}`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "Couldn't delete the list");
      toast("List deleted", "success");
      router.push("/lists");
      router.refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Couldn't delete the list", "error");
      setBusy(false);
    }
  }

  return (
    <div className="flex shrink-0 gap-2">
      <button type="button" onClick={() => setEditing(true)} className={ghostButton}>
        <Pencil className="h-3.5 w-3.5" /> Edit
      </button>
      <button type="button" onClick={() => setConfirming(true)} className={cn(ghostButton, "text-red-300 hover:text-red-200")}>
        <Trash2 className="h-3.5 w-3.5" /> Delete
      </button>

      <Modal open={editing} onClose={() => !busy && setEditing(false)} title="Edit list">
        <form onSubmit={save} className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-medium text-white/80">Name</span>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={120} required className={inputClass} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-medium text-white/80">Description</span>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              maxLength={2000}
              rows={3}
              className={cn(inputClass, "resize-none")}
            />
          </label>
          <div>
            <span className="mb-1.5 block text-[13px] font-medium text-white/80">Visibility</span>
            <div className="grid grid-cols-2 gap-2">
              {(["public", "private"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={form.visibility === v}
                  onClick={() => setForm({ ...form, visibility: v })}
                  className={cn(
                    "h-10 rounded-full text-sm font-medium transition",
                    form.visibility === v ? "bg-white text-black" : "glass glass-interactive text-white/70"
                  )}
                >
                  {v === "public" ? "Public" : "Private"}
                </button>
              ))}
            </div>
          </div>
          <button type="submit" disabled={busy || !form.name.trim()} className="glass-accent flex h-11 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold text-white disabled:opacity-60">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} Save changes
          </button>
        </form>
      </Modal>

      <Modal open={confirming} onClose={() => !busy && setConfirming(false)} title="Delete this list?">
        <p className="text-sm text-white/65">
          &ldquo;{name}&rdquo; and the films in it will be removed. The films themselves stay in your diary. This can&apos;t be undone.
        </p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setConfirming(false)} disabled={busy} className="glass glass-interactive h-11 rounded-full text-sm font-medium text-white">
            Cancel
          </button>
          <button type="button" onClick={remove} disabled={busy} className="flex h-11 items-center justify-center gap-2 rounded-full bg-red-600 text-sm font-semibold text-white transition hover:bg-red-500 disabled:opacity-60">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} Delete list
          </button>
        </div>
      </Modal>
    </div>
  );
}
