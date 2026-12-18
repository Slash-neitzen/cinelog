"use client";

import { forwardRef, useState } from "react";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";

/** Shared look for sign-in forms. */
export const inputClass =
  "h-11 w-full rounded-lg border border-white/10 bg-white/[0.03] px-3.5 text-[15px] text-white outline-none transition placeholder:text-white/30 hover:border-white/20 focus:border-accent focus:bg-white/[0.05] focus:ring-4 focus:ring-accent/15 aria-[invalid=true]:border-red-500/60";

export const primaryButtonClass =
  "flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-accent text-[15px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.15)] transition hover:bg-accent-dim active:scale-[0.99] disabled:pointer-events-none disabled:opacity-60";

export const secondaryButtonClass =
  "flex h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-white/10 bg-white/[0.04] text-[15px] font-medium text-white transition hover:border-white/20 hover:bg-white/[0.08] active:scale-[0.99]";

export const labelClass = "mb-2 block text-[13px] font-medium text-white/80";

export function Field({
  id,
  label,
  hint,
  trailing,
  prefix,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { id: string; label: string; hint?: React.ReactNode; trailing?: React.ReactNode; prefix?: string }) {
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className={labelClass}>
          {label}
        </label>
        {trailing}
      </div>
      <div className="relative">
        {prefix && <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[15px] text-white/40">{prefix}</span>}
        <input id={id} {...props} className={cn(inputClass, prefix && "pl-8", props.className)} />
      </div>
      {hint && <p className="mt-1.5 text-xs text-white/45">{hint}</p>}
    </div>
  );
}

export const PasswordField = forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { id: string; label: string; hint?: React.ReactNode; trailing?: React.ReactNode }
>(function PasswordField({ id, label, hint, trailing, ...props }, ref) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className={labelClass}>
          {label}
        </label>
        {trailing}
      </div>
      <div className="relative">
        <input ref={ref} id={id} type={visible ? "text" : "password"} {...props} className={cn(inputClass, "pr-11")} />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-white/40 transition hover:text-white"
        >
          {visible ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
        </button>
      </div>
      {hint && <p className="mt-1.5 text-xs text-white/45">{hint}</p>}
    </div>
  );
});

export function SubmitButton({ loading, children, disabled }: { loading?: boolean; children: React.ReactNode; disabled?: boolean }) {
  return (
    <button type="submit" disabled={loading || disabled} className={primaryButtonClass}>
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

export function FormAlert({ kind = "error", children }: { kind?: "error" | "success"; children: React.ReactNode }) {
  const Icon = kind === "error" ? AlertCircle : CheckCircle2;
  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      className={cn(
        "flex gap-2.5 rounded-lg border px-3.5 py-3 text-sm leading-snug",
        kind === "error" ? "border-red-500/25 bg-red-500/[0.08] text-red-200" : "border-emerald-500/25 bg-emerald-500/[0.08] text-emerald-200"
      )}
    >
      <Icon className={cn("mt-px h-4 w-4 shrink-0", kind === "error" ? "text-red-400" : "text-emerald-400")} aria-hidden />
      <div>{children}</div>
    </div>
  );
}

export function OrDivider({ label = "or" }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 py-1" role="separator">
      <div className="h-px flex-1 bg-white/10" />
      <span className="text-xs font-medium uppercase tracking-[0.12em] text-white/35">{label}</span>
      <div className="h-px flex-1 bg-white/10" />
    </div>
  );
}
