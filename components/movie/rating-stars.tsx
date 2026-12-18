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

export function RatingStars({ value, onChange, size = "md", readOnly = false }: RatingStarsProps) {
  const [hover, setHover] = useState<number | null>(null);
  const display = hover ?? value ?? 0;
  const starClass = SIZES[size];

  function handleInteraction(e: React.MouseEvent<HTMLDivElement>, star: number) {
    if (readOnly || !onChange) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const isHalf = e.clientX - rect.left < rect.width / 2;
    return star - (isHalf ? 0.5 : 0);
  }

  return (
    <div className={cn("flex items-center gap-0.5", !readOnly && "cursor-pointer")} role={readOnly ? undefined : "slider"} aria-label="Rating">
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = display >= star;
        const halfFilled = !filled && display >= star - 0.5;
        return (
          <div
            key={star}
            className="relative"
            onMouseMove={(e) => !readOnly && setHover(handleInteraction(e, star) ?? null)}
            onMouseLeave={() => setHover(null)}
            onClick={(e) => {
              const result = handleInteraction(e, star);
              if (result !== undefined) onChange?.(result);
            }}
          >
            <Star className={cn(starClass, "text-surface-border")} />
            {(filled || halfFilled) && (
              <div className="absolute inset-0 overflow-hidden" style={{ width: filled ? "100%" : "50%" }}>
                <Star className={cn(starClass, "fill-accent text-accent")} />
              </div>
            )}
          </div>
        );
      })}
      {value !== null && <span className="ml-1.5 text-sm font-medium text-muted">{value.toFixed(1)}</span>}
    </div>
  );
}
