import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ToastProvider } from "@/components/ui/toast";
import { Sidebar } from "@/components/navigation/sidebar";
import { MobileBottomNav } from "@/components/navigation/mobile-bottom-nav";
import { Topbar } from "@/components/navigation/topbar";
import { getSession } from "@/lib/auth/session";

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
    <html lang="en" className="dark">
      <body className="font-sans">
        <ToastProvider>
          <div className="flex min-h-screen">
            <Sidebar username={username} />
            <div className="flex min-h-screen min-w-0 flex-1 flex-col">
              <Topbar profile={session?.profile ?? null} />
              <main className="min-w-0 flex-1 px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-6 sm:px-6 lg:pb-10 lg:px-10">{children}</main>
            </div>
          </div>
          <MobileBottomNav username={username} />
        </ToastProvider>
      </body>
    </html>
  );
}
