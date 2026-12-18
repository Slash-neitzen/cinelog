import { AlertTriangle } from "lucide-react";

export function SetupNotice({ what }: { what: string }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-4 text-sm text-yellow-200">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <div>
        <p className="font-medium">{what} isn&apos;t configured yet.</p>
        <p className="mt-0.5 text-yellow-200/80">
          Add the required keys to your <code className="rounded bg-black/30 px-1">.env.local</code> file (see{" "}
          <code className="rounded bg-black/30 px-1">.env.example</code>) and restart the app.
        </p>
      </div>
    </div>
  );
}
