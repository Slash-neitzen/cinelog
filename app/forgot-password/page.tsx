"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { AuthShell } from "@/components/auth/auth-shell";
import { Field, FormAlert, SubmitButton } from "@/components/auth/form-ui";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError("Enter the email address you signed up with.");
      return;
    }
    setLoading(true);
    try {
      const { error: resetError } = await createClient().auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/callback?redirectTo=/reset-password`,
      });
      if (resetError) throw resetError;
      setSent(true);
    } catch (err) {
      const message = (err as Error)?.message ?? "";
      setError(/rate|security purposes/i.test(message) ? "Too many requests. Please wait a minute and try again." : "We couldn't send the email right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter the email you signed up with and we'll send you a link to choose a new password."
      footer={
        <Link href="/login" className="font-medium text-white underline-offset-4 hover:underline">
          Back to log in
        </Link>
      }
    >
      {sent ? (
        <FormAlert kind="success">
          If there&apos;s an account for <span className="font-medium text-white">{email.trim()}</span>, a reset link is on its way. It can take a
          minute; check your spam folder too.
        </FormAlert>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {error && <FormAlert>{error}</FormAlert>}
          <Field
            id="forgotpassword-email"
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
          <div className="pt-1">
            <SubmitButton loading={loading}>Send reset link</SubmitButton>
          </div>
        </form>
      )}
    </AuthShell>
  );
}
