import Image from "next/image";
import { BRAND, BRAND_NAME } from "@/lib/brand";
import { cn } from "@/lib/utils";

export function BrandLogo({
  className,
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src={BRAND.logoHeader}
      alt={BRAND_NAME}
      width={397}
      height={80}
      priority={priority}
      className={cn("h-8 w-auto md:h-9", className)}
    />
  );
}
