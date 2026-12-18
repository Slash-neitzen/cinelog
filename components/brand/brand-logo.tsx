import Image from "next/image";
import { cn } from "@/lib/utils/cn";

/** CineLog logo: the clapperboard mark plus the two-tone "CineLog" wordmark. */
export function BrandLogo({ size = "md", showText = true, className }: { size?: "sm" | "md" | "lg"; showText?: boolean; className?: string }) {
  const px = { sm: 28, md: 34, lg: 44 }[size];
  const text = { sm: "text-base", md: "text-lg", lg: "text-2xl" }[size];
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <Image src="/logo-mark.png" alt={showText ? "" : "CineLog"} width={px} height={px} priority className="shrink-0" />
      {showText && (
        <span className={cn("font-extrabold tracking-tight", text)}>
          <span className="text-white">Cine</span>
          <span className="text-brand">Log</span>
        </span>
      )}
    </span>
  );
}
