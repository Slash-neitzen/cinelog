"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center px-4 py-24 text-center">
      <AlertTriangle className="h-12 w-12 text-red-400" />
      <h1 className="mt-4 text-[28px] font-semibold leading-tight text-white sm:text-[32px]">Something went wrong</h1>
      <p className="mt-2 max-w-sm text-sm text-muted">
        We couldn&apos;t load this page. Please try again in a moment.
      </p>
      <div className="mt-6 flex items-center gap-3">
        <button onClick={reset} className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-dim">
          Try again
        </button>
        <Link href="/" className="rounded-lg border border-surface-border px-5 py-2.5 text-sm font-semibold text-white hover:bg-surface-card">
          Go home
        </Link>
      </div>
      {error.digest && <p className="mt-6 text-xs text-muted-foreground">Error reference: {error.digest}</p>}
    </div>
  );
}
