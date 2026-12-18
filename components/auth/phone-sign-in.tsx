"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { destinationAfterSignIn, getEnabledProviders } from "@/lib/auth/client-auth";

const COUNTRIES = [
  { code: "IN", dial: "91", name: "India" },
  { code: "US", dial: "1", name: "United States" },
  { code: "GB", dial: "44", name: "United Kingdom" },
  { code: "CA", dial: "1", name: "Canada" },
  { code: "AU", dial: "61", name: "Australia" },
  { code: "AE", dial: "971", name: "United Arab Emirates" },
  { code: "SA", dial: "966", name: "Saudi Arabia" },
  { code: "SG", dial: "65", name: "Singapore" },
  { code: "MY", dial: "60", name: "Malaysia" },
  { code: "PK", dial: "92", name: "Pakistan" },
  { code: "BD", dial: "880", name: "Bangladesh" },
  { code: "LK", dial: "94", name: "Sri Lanka" },
  { code: "NP", dial: "977", name: "Nepal" },
  { code: "PH", dial: "63", name: "Philippines" },
  { code: "ID", dial: "62", name: "Indonesia" },
  { code: "JP", dial: "81", name: "Japan" },
  { code: "KR", dial: "82", name: "South Korea" },
  { code: "DE", dial: "49", name: "Germany" },
  { code: "FR", dial: "33", name: "France" },
  { code: "ES", dial: "34", name: "Spain" },
  { code: "IT", dial: "39", name: "Italy" },
  { code: "NL", dial: "31", name: "Netherlands" },
  { code: "BR", dial: "55", name: "Brazil" },
  { code: "MX", dial: "52", name: "Mexico" },
  { code: "NG", dial: "234", name: "Nigeria" },
  { code: "ZA", dial: "27", name: "South Africa" },
  { code: "KE", dial: "254", name: "Kenya" },
];

const RESEND_SECONDS = 60;

function friendlyError(message: string | undefined): string {
  const m = (message ?? "").toLowerCase();
  if (m.includes("provider") || m.includes("disabled") || m.includes("not enabled")) return "Phone sign-in isn't set up yet. Please use email or Google for now.";
  if (m.includes("rate") || m.includes("too many") || m.includes("security purposes")) return "Too many attempts. Please wait a minute and try again.";
  if (m.includes("expired") || (m.includes("invalid") && m.includes("token"))) return "That code is wrong or has expired. Check it, or send a new one.";
  if (m.includes("phone") && m.includes("invalid")) return "That phone number doesn't look right. Check the country and number.";
  return "Something went wrong. Please try again.";
}

/** Sign in or create an account with a phone number and a 6-digit SMS code. */
export function PhoneSignIn({ redirectTo, onUseEmail }: { redirectTo: string | null; onUseEmail: () => void }) {
  const router = useRouter();
  const [country, setCountry] = useState("IN");
  const [number, setNumber] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getEnabledProviders().then(({ phone }) => {
      if (!phone) setError("Phone sign-in isn't set up yet. Please use email or Google for now.");
    });
  }, []);

  // Default the country to the visitor's region when we know it.
  useEffect(() => {
    const region = navigator.language.split("-")[1]?.toUpperCase();
    if (region && COUNTRIES.some((c) => c.code === region)) setCountry(region);
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  function fullNumber(): string | null {
    const dial = COUNTRIES.find((c) => c.code === country)?.dial ?? "";
    let digits = number.replace(/\D/g, "");
    if (digits.startsWith("0")) digits = digits.replace(/^0+/, ""); // drop a national trunk 0
    if (digits.startsWith(dial) && digits.length > 10) digits = digits.slice(dial.length); // pasted with country code
    const e164 = `+${dial}${digits}`;
    return /^\+\d{8,15}$/.test(e164) ? e164 : null;
  }

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);
    const phone = sentTo ?? fullNumber();
    if (!phone) {
      setError("Enter a valid phone number.");
      return;
    }
    setLoading(true);
    try {
      const { error: otpError } = await createClient().auth.signInWithOtp({ phone, options: { channel: "sms" } });
      if (otpError) throw otpError;
      setSentTo(phone);
      setCode("");
      setCooldown(RESEND_SECONDS);
      setTimeout(() => codeRef.current?.focus(), 50);
    } catch (err) {
      setError(friendlyError((err as Error)?.message));
    } finally {
      setLoading(false);
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    if (!sentTo) return;
    setError(null);
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit code from the text message.");
      return;
    }
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: verifyError } = await supabase.auth.verifyOtp({ phone: sentTo, token: code, type: "sms" });
      if (verifyError) throw verifyError;
      // Keep the button busy while the next page loads.
      router.push(await destinationAfterSignIn(supabase, redirectTo));
      router.refresh();
    } catch (err) {
      setError(friendlyError((err as Error)?.message));
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-surface-border bg-background px-3 py-2.5 text-sm text-white outline-none placeholder:text-muted-foreground focus:border-accent";
  const buttonClass =
    "flex w-full items-center justify-center gap-2 rounded-lg bg-accent py-2.5 text-sm font-semibold text-white transition hover:bg-accent-bright disabled:opacity-60";

  return (
    <div className="space-y-4">
      {error && (
        <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-400">
          {error}
        </p>
      )}

      {!sentTo ? (
        <form onSubmit={sendCode} className="space-y-4">
          <div>
            <label htmlFor="phone-number" className="mb-1.5 block text-sm font-medium text-white">
              Phone number
            </label>
            <div className="flex gap-2">
              <select
                aria-label="Country code"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-[6.5rem] shrink-0 rounded-lg border border-surface-border bg-background px-2 py-2.5 text-sm text-white outline-none focus:border-accent"
              >
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} +{c.dial}
                  </option>
                ))}
              </select>
              <input
                id="phone-number"
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                required
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                placeholder="98765 43210"
                className={inputClass}
              />
            </div>
            <p className="mt-1.5 text-xs text-muted">We&apos;ll text you a 6-digit code. Standard message rates may apply.</p>
          </div>
          <button type="submit" disabled={loading} className={buttonClass}>
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Send code
          </button>
        </form>
      ) : (
        <form onSubmit={verify} className="space-y-4">
          <div>
            <label htmlFor="phone-code" className="mb-1.5 block text-sm font-medium text-white">
              Enter the code sent to {sentTo}
            </label>
            <input
              id="phone-code"
              ref={codeRef}
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              required
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="123456"
              className={`${inputClass} text-center text-lg tracking-[0.5em]`}
            />
          </div>
          <button type="submit" disabled={loading || code.length !== 6} className={buttonClass}>
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Verify and continue
          </button>
          <div className="flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => {
                setSentTo(null);
                setError(null);
              }}
              className="text-muted hover:text-white"
            >
              Change number
            </button>
            <button type="button" disabled={cooldown > 0 || loading} onClick={() => sendCode()} className="text-accent-bright hover:text-white disabled:text-muted">
              {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
            </button>
          </div>
        </form>
      )}

      <button type="button" onClick={onUseEmail} className="flex items-center gap-1.5 text-sm text-muted hover:text-white">
        <ArrowLeft className="h-4 w-4" /> Use email instead
      </button>
    </div>
  );
}
