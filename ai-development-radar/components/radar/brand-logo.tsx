import { BRAND_NAME } from "@/lib/brand";
import { cn } from "@/lib/utils";

export function BrandLogo({
  className,
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2.5 whitespace-nowrap font-sans text-title-sm tracking-tight text-on-surface",
        className,
      )}
      aria-label={BRAND_NAME}
      data-priority={priority ? "true" : undefined}
    >
      <span className="size-2 shrink-0 rounded-full bg-primary" aria-hidden />
      <span>
        AI <span className="hidden md:inline">Development </span>
        <span className="md:hidden">Dev </span>
        Radar
      </span>
    </span>
  );
}
