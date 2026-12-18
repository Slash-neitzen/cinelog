"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { AuthShell, OAuthButtons } from "@/components/auth/auth-shell";
import { PhoneSignIn } from "@/components/auth/phone-sign-in";
import { destinationAfterSignIn, startGoogleSignIn } from "@/lib/auth/client-auth";
import { loginSchema } from "@/lib/validation";
import { safeRedirectPath } from "@/lib/utils/safe-redirect";

function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = safeRedirectPath(searchParams.get("redirectTo"));
  const [error, setError] = useState<string | null>(
    searchParams.get("error") === "link" ? "That sign-in link is invalid or has expired. Please try again." : null
  );
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"email" | "phone">("email");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid input");
      return;
    }
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (signInError) {
        setError(
          signInError.message === "Invalid login credentials"
            ? "Incorrect email or password."
            : signInError.message === "Email not confirmed"
            ? "Please confirm your email first -- check your inbox for the link."
            : signInError.message
        );
        setLoading(false);
        return;
      }
      // Keep the button in its loading state while the next page loads.
      router.push(await destinationAfterSignIn(supabase, redirectTo));
      router.refresh();
    } catch {
      setError("Sign-in is unavailable right now. Please try again later.");
      setLoading(false);
    }
  }

  async function google() {
    setError(null);
    try {
      const message = await startGoogleSignIn(createClient(), redirectTo);
      if (message) setError(message);
    } catch {
      setError("Google sign-in isn't available right now. Please try again.");
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to continue your movie journey."
      footer={
        <>
          Don&apos;t have an account?{" "}
          <Link href="/signup" className="font-medium text-accent-bright hover:text-white">
            Sign up
          </Link>
        </>
      }
    >
      {mode === "phone" ? (
        <PhoneSignIn redirectTo={redirectTo} onUseEmail={() => setMode("email")} />
      ) : (
      <>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-400">{error}</p>}
        <div>
          <label htmlFor="login-email" className="mb-1.5 block text-sm font-medium text-white">Email</label>
          <input
            id="login-email"
            autoComplete="email"
            autoCapitalize="none"
            inputMode="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-lg border border-surface-border bg-background px-3 py-2.5 text-sm text-white outline-none placeholder:text-muted-foreground focus:border-accent"
          />
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="login-password" className="block text-sm font-medium text-white">Password</label>
            <Link href="/forgot-password" className="text-xs text-accent-bright hover:text-white">
              Forgot password?
            </Link>
          </div>
          <input
            id="login-password"
            autoComplete="current-password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            className="w-full rounded-lg border border-surface-border bg-background px-3 py-2.5 text-sm text-white outline-none focus:border-accent"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent py-2.5 text-sm font-semibold text-white transition hover:bg-accent-bright disabled:opacity-60"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          Log in
        </button>
      </form>
      <OAuthButtons onGoogle={google} onPhone={() => { setError(null); setMode("phone"); }} />
      </>
      )}
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
