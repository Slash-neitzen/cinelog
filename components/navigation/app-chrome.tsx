"use client";

import { usePathname } from "next/navigation";

// Pages that show only their own centred form, with no sidebar, top bar or
// bottom tabs around them.
const STANDALONE_ROUTES = ["/login", "/signup", "/forgot-password", "/reset-password"];

export function AppChrome({
  sidebar,
  topbar,
  bottomNav,
  assistant,
  children,
}: {
  sidebar: React.ReactNode;
  topbar: React.ReactNode;
  bottomNav: React.ReactNode;
  assistant?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  if (STANDALONE_ROUTES.includes(pathname)) {
    return <main>{children}</main>;
  }

  return (
    <>
      {/* Faint ambient light behind the app, so glass surfaces have something to show through. */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(55%_45%_at_10%_-5%,rgba(232,50,60,0.11),transparent_70%),radial-gradient(45%_40%_at_105%_105%,rgba(110,120,255,0.07),transparent_70%)]"
      />
      <div className="flex min-h-screen">
        {sidebar}
        <div className="flex min-h-screen min-w-0 flex-1 flex-col">
          {topbar}
          <main className="min-w-0 flex-1 px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-6 sm:px-6 lg:px-10 lg:pb-10">
            {children}
          </main>
        </div>
      </div>
      {bottomNav}
      {assistant}
    </>
  );
}
