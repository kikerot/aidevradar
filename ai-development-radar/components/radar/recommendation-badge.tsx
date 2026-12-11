import { cn } from "@/lib/utils";
import { RadarLevelIcon } from "@/components/radar/radar-level-icon";
import { radarLevelFrom } from "@/lib/radar/levels";

const STYLES = {
  breakout:
    "border-beam/50 bg-beam/10 px-2.5 py-1 text-[11px] font-semibold tracking-[0.14em] text-beam-glow",
  must_try:
    "border-signal/50 bg-signal/15 px-2.5 py-1 text-[11px] font-semibold tracking-[0.14em] text-signal",
  try: "border-outline-variant bg-surface-container-low px-2 py-0.5 text-[10px] font-semibold tracking-[0.14em] text-on-surface",
  watch: "border-outline-variant bg-transparent px-2 py-0.5 text-[10px] font-semibold tracking-[0.14em] text-on-surface-variant",
  low_priority:
    "border-outline-variant bg-transparent px-2 py-0.5 text-[10px] font-medium tracking-[0.12em] text-on-surface-variant",
  ignore: "border-outline-variant/60 bg-transparent px-2 py-0.5 text-[10px] font-medium tracking-[0.12em] text-on-surface-variant",
} as const;

export function RecommendationBadge({
  value,
  score,
  label,
}: {
  value?: string | null;
  score?: number | null;
  label: string;
}) {
  const level = radarLevelFrom(score, value);
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border uppercase", STYLES[level])}>
      <RadarLevelIcon score={score} priority={value} size="xs" alt={label} className="size-5" />
      {label}
    </span>
  );
}
