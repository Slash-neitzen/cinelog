"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { AuthShell } from "@/components/auth/auth-shell";
import { FormAlert, PasswordField, SubmitButton } from "@/components/auth/form-ui";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Use at least 8 characters.");
      return;
    }
    setLoading(true);
    try {
      const { error: updateError } = await createClient().auth.updateUser({ password });
      if (updateError) throw updateError;
      setDone(true);
      setTimeout(() => {
        router.push("/");
        router.refresh();
      }, 1500);
    } catch (err) {
      const message = (err as Error)?.message ?? "";
      setError(
        /session|not authenticated|jwt/i.test(message)
          ? "This reset link has expired. Request a new one from the log-in page."
          : /different from the old/i.test(message)
          ? "Choose a password you haven't used before."
          : "We couldn't update your password. Please try again."
      );
      setLoading(false);
    }
  }

  return (
    <AuthShell title="Choose a new password" subtitle="Pick something you don't use on other sites.">
      {done ? (
        <FormAlert kind="success">Password updated. Taking you to CineLog&hellip;</FormAlert>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {error && <FormAlert>{error}</FormAlert>}
          <PasswordField
            id="resetpassword-new-password"
            label="New password"
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            hint="At least 8 characters."
          />
          <div className="pt-1">
            <SubmitButton loading={loading}>Update password</SubmitButton>
          </div>
        </form>
      )}
    </AuthShell>
  );
}
