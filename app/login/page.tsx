"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { AuthShell, OAuthButtons } from "@/components/auth/auth-shell";
import { PhoneSignIn } from "@/components/auth/phone-sign-in";
import { Field, FormAlert, PasswordField, SubmitButton } from "@/components/auth/form-ui";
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
            ? "Please confirm your email first. Check your inbox for the link."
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
      title="Log in to CineLog"
      subtitle="Good to see you again."
      footer={
        <>
          New to CineLog?{" "}
          <Link href="/signup" className="font-medium text-white underline-offset-4 hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      {mode === "phone" ? (
        <PhoneSignIn redirectTo={redirectTo} onUseEmail={() => setMode("email")} />
      ) : (
        <div className="space-y-5">
          {error && <FormAlert>{error}</FormAlert>}
          <OAuthButtons
            onGoogle={google}
            onPhone={() => {
              setError(null);
              setMode("phone");
            }}
          />
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Field
              id="login-email"
              label="Email"
              autoComplete="email"
              autoCapitalize="none"
              inputMode="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
            <PasswordField
              id="login-password"
              label="Password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              trailing={
                <Link href="/forgot-password" className="text-[13px] text-white/55 transition hover:text-white">
                  Forgot password?
                </Link>
              }
            />
            <div className="pt-1">
              <SubmitButton loading={loading}>Log in</SubmitButton>
            </div>
          </form>
        </div>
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
