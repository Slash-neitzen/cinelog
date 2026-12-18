"use client";

import { usePathname } from "next/navigation";

// Pages that show only their own centred form, with no sidebar, top bar or
// bottom tabs around them.
const STANDALONE_ROUTES = ["/login", "/signup", "/forgot-password", "/reset-password"];

export function AppChrome({
  sidebar,
  topbar,
  bottomNav,
  children,
}: {
  sidebar: React.ReactNode;
  topbar: React.ReactNode;
  bottomNav: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  if (STANDALONE_ROUTES.includes(pathname)) {
    return <main>{children}</main>;
  }

  return (
    <>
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
    </>
  );
}
