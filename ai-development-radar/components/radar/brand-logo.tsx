import { BrandMark } from "@/components/radar/brand-mark";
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
      <BrandMark className="size-6" />
      <span>
        AI <span className="hidden md:inline">Development </span>
        <span className="md:hidden">Dev </span>
        Radar
      </span>
    </span>
  );
}
