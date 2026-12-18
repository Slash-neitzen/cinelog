"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { AuthShell, OAuthButtons } from "@/components/auth/auth-shell";
import { PhoneSignIn } from "@/components/auth/phone-sign-in";
import { Field, FormAlert, PasswordField, SubmitButton } from "@/components/auth/form-ui";
import { startGoogleSignIn } from "@/lib/auth/client-auth";
import { signupSchema } from "@/lib/validation";
import { slugifyUsername } from "@/lib/utils/format";

export default function SignupPage() {
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const [mode, setMode] = useState<"email" | "phone">("email");
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);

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
          data: { full_name: fullName.trim(), username: username.toLowerCase() },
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
        setInfo(`Almost there. We sent a confirmation link to ${email.trim()}. Open it to finish creating your account.`);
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
      title="Create your account"
      subtitle="Rate films, keep a watchlist, and get picks that fit your taste."
      footer={
        <>
          Already on CineLog?{" "}
          <Link href="/login" className="font-medium text-white underline-offset-4 hover:underline">
            Log in
          </Link>
        </>
      }
    >
      {mode === "phone" ? (
        <PhoneSignIn redirectTo="/onboarding" onUseEmail={() => setMode("email")} />
      ) : info ? (
        <FormAlert kind="success">{info}</FormAlert>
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
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                id="signup-full-name"
                label="Name"
                autoComplete="name"
                required
                maxLength={80}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Alex Rivera"
              />
              <Field
                id="signup-username"
                label="Username"
                prefix="@"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                required
                maxLength={30}
                value={username}
                onChange={(e) => setUsername(slugifyUsername(e.target.value))}
                placeholder="alexrivera"
              />
            </div>
            <Field
              id="signup-email"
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
              id="signup-password"
              label="Password"
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              hint="At least 8 characters."
            />
            <div className="pt-1">
              <SubmitButton loading={loading}>Create account</SubmitButton>
            </div>
          </form>
        </div>
      )}
    </AuthShell>
  );
}
