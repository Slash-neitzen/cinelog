"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { AuthShell, OAuthButtons } from "@/components/auth/auth-shell";
import { PhoneSignIn } from "@/components/auth/phone-sign-in";
import { startGoogleSignIn } from "@/lib/auth/client-auth";
import { signupSchema } from "@/lib/validation";
import { slugifyUsername } from "@/lib/utils/format";

export default function SignupPage() {
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const [mode, setMode] = useState<"email" | "phone">("email");
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    const parsed = signupSchema.safeParse({ fullName, username, email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid input");
      return;
    }

    setLoading(true);
    try {
      const availabilityRes = await fetch(`/api/auth/check-username?username=${encodeURIComponent(username)}`);
      if (!availabilityRes.ok) throw new Error("Sign-up is unavailable right now. Please try again later.");
      const availability = await availabilityRes.json();
      if (!availability.available) {
        setError(availability.reason || "That username is already taken");
        setLoading(false);
        return;
      }

      const supabase = createClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName, username: username.toLowerCase() },
          emailRedirectTo: `${window.location.origin}/auth/callback?redirectTo=/onboarding`,
        },
      });
      if (signUpError) {
        throw new Error(
          /already registered|already exists/i.test(signUpError.message)
            ? "An account with this email already exists. Try logging in instead."
            : signUpError.message
        );
      }

      if (!data.session) {
        setInfo("Check your email to confirm your account, then log in to finish setup.");
        setLoading(false);
        return;
      }

      router.push("/onboarding");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setLoading(false);
    }
  }

  async function google() {
    setError(null);
    try {
      const message = await startGoogleSignIn(createClient(), "/onboarding");
      if (message) setError(message);
    } catch {
      setError("Google sign-up isn't available right now. Please try again.");
    }
  }

  return (
    <AuthShell
      title="Join a community of movie lovers."
      subtitle="Track what you watch. Get personalized recommendations."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-accent-bright hover:text-white">
            Log in
          </Link>
        </>
      }
    >
      {mode === "phone" ? (
        <PhoneSignIn redirectTo="/onboarding" onUseEmail={() => setMode("email")} />
      ) : (
      <>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-400">{error}</p>}
        {info && <p role="status" className="rounded-lg bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">{info}</p>}
        <div>
          <label htmlFor="signup-full-name" className="mb-1.5 block text-sm font-medium text-white">Full name</label>
          <input
            id="signup-full-name"
            autoComplete="name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Alex Rivera"
            className="w-full rounded-lg border border-surface-border bg-background px-3 py-2.5 text-sm text-white outline-none placeholder:text-muted-foreground focus:border-accent"
          />
        </div>
        <div>
          <label htmlFor="signup-username" className="mb-1.5 block text-sm font-medium text-white">Username</label>
          <input
            id="signup-username"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
            value={username}
            onChange={(e) => setUsername(slugifyUsername(e.target.value))}
            placeholder="alexrivera"
            className="w-full rounded-lg border border-surface-border bg-background px-3 py-2.5 text-sm text-white outline-none placeholder:text-muted-foreground focus:border-accent"
          />
        </div>
        <div>
          <label htmlFor="signup-email" className="mb-1.5 block text-sm font-medium text-white">Email</label>
          <input
            id="signup-email"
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
          <label htmlFor="signup-password" className="mb-1.5 block text-sm font-medium text-white">Password</label>
          <input
            id="signup-password"
            autoComplete="new-password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-surface-border bg-background px-3 py-2.5 text-sm text-white outline-none focus:border-accent"
          />
        </div>
        <div>
          <label htmlFor="signup-confirm-password" className="mb-1.5 block text-sm font-medium text-white">Confirm password</label>
          <input
            id="signup-confirm-password"
            autoComplete="new-password"
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full rounded-lg border border-surface-border bg-background px-3 py-2.5 text-sm text-white outline-none focus:border-accent"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent py-2.5 text-sm font-semibold text-white transition hover:bg-accent-bright disabled:opacity-60"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          Sign up
        </button>
      </form>
      <OAuthButtons onGoogle={google} onPhone={() => { setError(null); setMode("phone"); }} />
      </>
      )}
    </AuthShell>
  );
}
