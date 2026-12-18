import Link from "next/link";
import { Film } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <Film className="h-12 w-12 text-muted" />
      <h1 className="mt-4 text-[28px] font-semibold leading-tight text-white sm:text-[32px]">Page not found</h1>
      <p className="mt-2 max-w-sm text-sm text-muted">The movie, list, or page you're looking for doesn't exist or may have been removed.</p>
      <Link href="/" className="mt-6 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-dim">
        Back to CineLog
      </Link>
    </div>
  );
}
