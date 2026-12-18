import Image from "next/image";
import { cn } from "@/lib/utils/cn";

const SIZES = { xs: 24, sm: 32, md: 40, lg: 64, xl: 96 };

export function UserAvatar({
  src,
  name,
  size = "md",
  className,
}: {
  src?: string | null;
  name: string;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const px = SIZES[size];
  const initials = name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div
      className={cn("relative shrink-0 overflow-hidden rounded-full bg-accent-muted ring-1 ring-surface-border", className)}
      style={{ width: px, height: px }}
    >
      {src ? (
        <Image src={src} alt={name} fill sizes={`${px}px`} className="object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-accent-bright">
          {initials || "?"}
        </div>
      )}
    </div>
  );
}
