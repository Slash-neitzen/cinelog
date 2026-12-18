import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/ui/toast";
import { Sidebar } from "@/components/navigation/sidebar";
import { MobileBottomNav } from "@/components/navigation/mobile-bottom-nav";
import { Topbar } from "@/components/navigation/topbar";
import { AppChrome } from "@/components/navigation/app-chrome";
import { getSession } from "@/lib/auth/session";

// Text face and a display face for headings. Self-hosted by Next, no layout shift.
const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display", display: "swap" });

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "CineLog — Good movies. Better people.", template: "%s | CineLog" },
  description:
    "Discover movies, get AI-powered recommendations, track what you watch, and connect with a community of film lovers on CineLog.",
  openGraph: {
    title: "CineLog — Good movies. Better people.",
    description: "AI-powered movie discovery, tracking, and a social community for film lovers.",
    siteName: "CineLog",
    type: "website",
  },
  applicationName: "CineLog",
  appleWebApp: { capable: true, title: "CineLog", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
  twitter: { card: "summary_large_image", title: "CineLog", description: "Good movies. Better people." },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0a0b0d",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession().catch(() => null);
  const username = session?.profile?.username ?? null;

  return (
    <html lang="en" className={`dark ${sans.variable} ${display.variable}`}>
      <body className="font-sans antialiased">
        <ToastProvider>
          <AppChrome
            sidebar={<Sidebar username={username} />}
            topbar={<Topbar profile={session?.profile ?? null} />}
            bottomNav={<MobileBottomNav username={username} />}
          >
            {children}
          </AppChrome>
        </ToastProvider>
      </body>
    </html>
  );
}
