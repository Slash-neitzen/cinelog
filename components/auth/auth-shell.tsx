import { Smartphone } from "lucide-react";
import { OrDivider, secondaryButtonClass } from "@/components/auth/form-ui";

/** Heading, form and footer for an auth page. The surrounding frame (logo, posters) comes from AuthFrame. */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="animate-fade-in">
      <h1 className="font-display text-[28px] font-semibold leading-tight tracking-tight text-white sm:text-[32px]">{title}</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-white/55">{subtitle}</p>
      <div className="mt-8">{children}</div>
      {footer && <p className="mt-8 text-sm text-white/55">{footer}</p>}
    </div>
  );
}

/** Google and phone options, shown above the email form with an "or" divider below. */
export function OAuthButtons({ onGoogle, onPhone }: { onGoogle: () => void; onPhone: () => void }) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <button type="button" onClick={onGoogle} aria-label="Continue with Google" className={secondaryButtonClass}>
          <GoogleIcon /> Google
        </button>
        <button type="button" onClick={onPhone} aria-label="Continue with phone number" className={secondaryButtonClass}>
          <Smartphone className="h-[18px] w-[18px] text-white/70" aria-hidden /> Phone
        </button>
      </div>
      <OrDivider label="or with email" />
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden>
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.55c2.08-1.92 3.28-4.74 3.28-8.1z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.55-2.77c-.98.66-2.24 1.06-3.73 1.06-2.87 0-5.3-1.94-6.17-4.53H2.18v2.85A11 11 0 0 0 12 23z" />
      <path fill="#FBBC05" d="M5.83 14.1a6.6 6.6 0 0 1 0-4.2V7.05H2.18a11 11 0 0 0 0 9.9z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1a11 11 0 0 0-9.82 6.05l3.65 2.85C6.7 7.32 9.13 5.38 12 5.38z" />
    </svg>
  );
}
