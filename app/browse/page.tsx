import type { Metadata } from "next";
import Link from "next/link";
import { browseMenu } from "@/lib/browse/charts";

export const metadata: Metadata = { title: "Browse", description: "Charts and lists: by release date, genre, country, popularity, rating and decade." };

export default function BrowsePage() {
  const groups = browseMenu();
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-[28px] font-semibold leading-tight text-white sm:text-[32px]">Browse</h1>
      <p className="mt-2 text-sm text-white/55">Charts and lists built from TMDB ratings.</p>
      <div className="mt-8 columns-1 gap-4 sm:columns-2 lg:columns-3">
        {groups.map((group) => (
          <section key={group.label} className="glass-panel mb-4 break-inside-avoid rounded-2xl p-5">
            <h2 className="font-sans text-[15px] font-semibold text-white">
              {group.href ? (
                <Link href={group.href} className="hover:text-white/75">
                  {group.label} →
                </Link>
              ) : (
                group.label
              )}
            </h2>
            {group.sections?.map((section, i) => (
              <div key={i} className="mt-3">
                {section.heading && <p className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-white/35">{section.heading}</p>}
                <ul className="flex flex-wrap gap-1.5">
                  {section.links.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className="glass glass-interactive inline-block rounded-full px-3 py-1.5 text-[13px] text-white/80 hover:text-white">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
