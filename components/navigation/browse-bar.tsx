"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { browseMenu, type MenuGroup } from "@/lib/browse/charts";
import { cn } from "@/lib/utils/cn";

const MENU_WIDTH = 520;

/** Chart and list tabs under the search bar. Every tab is visible from tablet up (the row wraps);
 *  phones scroll it sideways. Each tab opens a glass menu. */
export function BrowseBar() {
  const groups = useMemo(() => browseMenu(), []);
  const pathname = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  const [pos, setPos] = useState<{ left: number; top: number; width: number }>({
    left: 0,
    top: 0,
    width: MENU_WIDTH,
  });
  const barRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  // Slides up behind the header while scrolling down; back on scrolling up or near the top.
  // It only moves (transform), never changes size: a height change would shift the page,
  // the browser would report that as a scroll, and the row would flicker in and out.
  const [hidden, setHidden] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  // While folded away, its tabs can't be clicked or focused. (React 18 has no `inert` prop.)
  useEffect(() => {
    wrapRef.current?.toggleAttribute("inert", hidden);
  }, [hidden]);

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y < 80) setHidden(false);
      else if (y > lastY + 6) {
        setHidden(true);
        setOpen(null);
      } else if (y < lastY - 6) setHidden(false);
      else return; // tiny movements: keep the current state and the reference point
      lastY = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Show it again on a new page.
  useEffect(() => setHidden(false), [pathname]);

  // Close on navigation.
  useEffect(() => setOpen(null), [pathname]);

  // The menu is rendered at the end of <body>, so move keyboard focus into it when it opens.
  useEffect(() => {
    if (open) menuRef.current?.querySelector<HTMLElement>("a")?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!menuRef.current?.contains(t) && !barRef.current?.contains(t))
        setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(null);
      buttonRef.current?.focus();
    };
    const onClose = () => setOpen(null);
    // The tab row can scroll sideways (and does when a half-hidden tab is clicked): keep the menu under its tab.
    const onScroll = () => buttonRef.current && place(buttonRef.current);
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onClose);
    barRef.current?.addEventListener("scroll", onScroll, { passive: true });
    const bar = barRef.current;
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onClose);
      bar?.removeEventListener("scroll", onScroll);
    };
  }, [open]);

  function place(button: HTMLButtonElement) {
    const r = button.getBoundingClientRect();
    const vw = window.innerWidth;
    const width = Math.min(MENU_WIDTH, vw - 16);
    setPos({
      left: Math.min(Math.max(8, r.left), vw - width - 8),
      top: r.bottom + 8,
      width,
    });
  }

  function toggle(label: string, button: HTMLButtonElement) {
    if (open === label) return setOpen(null);
    button.scrollIntoView({ block: "nearest", inline: "nearest" });
    buttonRef.current = button;
    place(button);
    setOpen(label);
  }

  const isActive = (g: MenuGroup) =>
    g.href
      ? pathname === g.href
      : (g.sections ?? []).some((s) =>
          s.links.some((l) => l.href === pathname),
        );
  const current = groups.find((g) => g.label === open);

  return (
    <>
      <div
        ref={wrapRef}
        className={cn(
          "glass sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-20 !rounded-none !border-x-0 !border-t-0 !shadow-[inset_0_-1px_0_rgba(255,255,255,0.06)]",
          "transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none",
          hidden ? "pointer-events-none -translate-y-full opacity-0" : "translate-y-0 opacity-100",
        )}
      >
      <div
        ref={barRef}
        className={cn(
          "flex gap-1.5 overflow-x-auto px-4 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          // Phones: one scrolling line with soft edges instead of words cut off mid-tab.
          "[mask-image:linear-gradient(90deg,transparent,#000_16px,#000_calc(100%-16px),transparent)]",
          // Tablet and up: wrap so the whole row is always on screen.
          "sm:flex-wrap sm:gap-y-2 sm:overflow-visible sm:px-6 sm:[mask-image:none] lg:px-10",
        )}
      >
        <Link
          href="/browse"
          className={cn(tabClass, pathname === "/browse" && activeClass)}
          aria-current={pathname === "/browse" ? "page" : undefined}
        >
          All charts
        </Link>
        {groups.map((g) =>
          g.href ? (
            <Link
              key={g.label}
              href={g.href}
              className={cn(tabClass, isActive(g) && activeClass)}
              aria-current={isActive(g) ? "page" : undefined}
            >
              {g.label}
            </Link>
          ) : (
            <button
              key={g.label}
              type="button"
              aria-expanded={open === g.label}
              aria-haspopup="menu"
              onClick={(e) => toggle(g.label, e.currentTarget)}
              className={cn(
                tabClass,
                "gap-1",
                (isActive(g) || open === g.label) && activeClass,
              )}
            >
              {g.label}
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 opacity-60 transition-transform",
                  open === g.label && "rotate-180",
                )}
              />
            </button>
          ),
        )}
      </div>
      </div>

      {/* Rendered into <body>: inside the blurred header, "fixed" would be relative to the header, not the screen. */}
      {current?.sections &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label={current.label}
            style={{ left: pos.left, top: pos.top, width: pos.width }}
            className="glass-thick fixed z-50 max-h-[min(70vh,560px)] overflow-y-auto rounded-2xl p-2"
          >
            {current.sections.map((section, i) => (
              <div
                key={i}
                className={cn(
                  i > 0 && "mt-1 border-t border-white/[0.07] pt-1",
                )}
              >
                {section.heading && (
                  <p className="px-3 pb-1 pt-2 text-[11px] font-medium uppercase tracking-[0.14em] text-white/35">
                    {section.heading}
                  </p>
                )}
                <div
                  className={cn(
                    "grid gap-0.5",
                    section.links.length > 6 ? "grid-cols-2" : "grid-cols-1",
                  )}
                >
                  {section.links.map((link) => (
                    <Link
                      key={link.href + link.label}
                      role="menuitem"
                      href={link.href}
                      onClick={() => setOpen(null)}
                      className={cn(
                        "rounded-xl px-3 py-2 text-[13px] leading-snug text-white/80 transition hover:bg-white/[0.08] hover:text-white",
                        pathname === link.href && "bg-white/[0.08] text-white",
                      )}
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}

const tabClass =
  // Dark, nearly solid pills: the header behind them is see-through, so bright posters would wash out light text.
  "inline-flex h-8 shrink-0 items-center whitespace-nowrap rounded-full border border-white/[0.14] bg-[rgba(14,14,18,0.82)] px-3 text-[13px] font-semibold text-white shadow-[0_2px_10px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.08)] transition hover:border-white/30 hover:bg-[rgba(34,34,40,0.92)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70";
const activeClass =
  "border-white bg-white text-neutral-950 hover:border-white hover:bg-white/90";
