"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface RatingStarsProps {
  value: number | null;
  onChange?: (value: number) => void;
  size?: "sm" | "md" | "lg";
  readOnly?: boolean;
}

const SIZES = { sm: "h-3.5 w-3.5", md: "h-5 w-5", lg: "h-7 w-7" };

/** Ratings go from 0.5 to 5 in half-star steps. */
export function RatingStars({ value, onChange, size = "md", readOnly = false }: RatingStarsProps) {
  const [hover, setHover] = useState<number | null>(null);
  const interactive = !readOnly && !!onChange;
  const display = (interactive ? hover : null) ?? value ?? 0;
  const starClass = SIZES[size];

  function valueAt(e: React.PointerEvent<HTMLElement> | React.MouseEvent<HTMLElement>, star: number) {
    const rect = e.currentTarget.getBoundingClientRect();
    return e.clientX - rect.left < rect.width / 2 ? star - 0.5 : star;
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (!interactive) return;
    const current = value ?? 0;
    let next: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") next = Math.min(5, current + 0.5);
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = Math.max(0.5, current - 0.5);
    if (e.key === "Home") next = 0.5;
    if (e.key === "End") next = 5;
    if (/^[1-5]$/.test(e.key)) next = Number(e.key);
    if (next !== null) {
      e.preventDefault();
      onChange?.(next);
    }
  }

  const stars = [1, 2, 3, 4, 5].map((star) => {
    const filled = display >= star;
    const halfFilled = !filled && display >= star - 0.5;
    return (
      <span
        key={star}
        className={cn("relative", interactive && "touch-manipulation p-0.5")}
        // Hover preview only for a real mouse: on touch screens a tap would
        // otherwise leave a stuck preview behind.
        onPointerMove={(e) => interactive && e.pointerType === "mouse" && setHover(valueAt(e, star))}
        onClick={(e) => interactive && onChange?.(valueAt(e, star))}
      >
        <Star className={cn(starClass, "text-surface-border")} aria-hidden />
        {(filled || halfFilled) && (
          <span className={cn("absolute inset-0 overflow-hidden", interactive && "p-0.5")} style={{ width: filled ? "100%" : "50%" }}>
            <Star className={cn(starClass, "fill-accent text-accent-bright")} aria-hidden />
          </span>
        )}
      </span>
    );
  });

  if (!interactive) {
    return (
      <div className="flex items-center gap-0.5" role="img" aria-label={value ? `Rated ${value} out of 5` : "Not rated"}>
        {stars}
        {value !== null && <span className="ml-1.5 text-sm font-medium text-muted">{value.toFixed(1)}</span>}
      </div>
    );
  }

  return (
    <div
      className="flex cursor-pointer select-none items-center gap-0.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-accent"
      role="slider"
      tabIndex={0}
      aria-label="Your rating"
      aria-valuemin={0.5}
      aria-valuemax={5}
      aria-valuenow={value ?? undefined}
      aria-valuetext={value ? `${value} out of 5 stars` : "Not rated"}
      onKeyDown={handleKeyDown}
      onPointerLeave={() => setHover(null)}
    >
      {stars}
      {value !== null && <span className="ml-1.5 text-sm font-medium text-muted">{value.toFixed(1)}</span>}
    </div>
  );
}
