"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <AlertTriangle className="h-12 w-12 text-red-400" />
      <h1 className="mt-4 text-2xl font-bold text-white">Something went wrong</h1>
      <p className="mt-2 max-w-sm text-sm text-muted">
        {error.message.includes("TMDB") || error.message.includes("Supabase")
          ? error.message
          : "An unexpected error occurred. Please try again."}
      </p>
      <button onClick={reset} className="mt-6 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-black hover:bg-accent-bright">
        Try again
      </button>
    </div>
  );
}
