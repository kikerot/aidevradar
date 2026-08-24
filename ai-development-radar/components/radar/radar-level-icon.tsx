import Image from "next/image";
import { cn } from "@/lib/utils";
import { RADAR_LEVEL_ICON, radarLevelFrom } from "@/lib/radar/levels";
import type { RadarLevel } from "@/lib/radar/types";

const SIZES = {
  xs: 20,
  sm: 28,
  md: 40,
  lg: 72,
  xl: 96,
} as const;

export function RadarLevelIcon({
  score,
  priority,
  size = "sm",
  alt,
  className,
  priorityLoad = false,
}: {
  score?: number | null;
  priority?: string | null;
  size?: keyof typeof SIZES;
  alt: string;
  className?: string;
  priorityLoad?: boolean;
}) {
  const level: RadarLevel = radarLevelFrom(score, priority);
  const px = SIZES[size];
  return (
    <Image
      src={RADAR_LEVEL_ICON[level]}
      alt={alt}
      width={px}
      height={px}
      sizes={`${px}px`}
      priority={priorityLoad}
      aria-hidden={alt ? undefined : true}
      className={cn("shrink-0 object-contain", className)}
    />
  );
}
