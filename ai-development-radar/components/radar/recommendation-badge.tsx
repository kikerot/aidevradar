import { cn } from "@/lib/utils";
import { RadarLevelIcon } from "@/components/radar/radar-level-icon";
import { radarLevelFrom } from "@/lib/radar/levels";

const STYLES = {
  breakout:
    "border-amber-200/50 bg-amber-200/10 px-2.5 py-1 text-[11px] font-semibold tracking-[0.14em] text-amber-100",
  must_try:
    "border-amber-300/50 bg-amber-300/15 px-2.5 py-1 text-[11px] font-semibold tracking-[0.14em] text-amber-200",
  try: "border-white/15 bg-white/[0.04] px-2 py-0.5 text-[10px] font-semibold tracking-[0.14em] text-zinc-100",
  watch: "border-white/10 bg-transparent px-2 py-0.5 text-[10px] font-semibold tracking-[0.14em] text-zinc-300",
  low_priority:
    "border-white/10 bg-transparent px-2 py-0.5 text-[10px] font-medium tracking-[0.12em] text-zinc-500",
  ignore: "border-white/5 bg-transparent px-2 py-0.5 text-[10px] font-medium tracking-[0.12em] text-zinc-600",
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
