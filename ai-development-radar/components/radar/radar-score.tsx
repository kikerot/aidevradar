import { cn } from "@/lib/utils";
import { RadarMark } from "@/components/radar/radar-mark";
import { radarLevelFrom } from "@/lib/radar/levels";

const SIZE = {
  sm: { label: "text-[10px]", bar: "h-1" },
  md: { label: "text-[11px]", bar: "h-1.5" },
  lg: { label: "text-xs", bar: "h-2" },
} as const;

export type RadarScoreProps = {
  score: number | null | undefined;
  label: string;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  heading?: string;
};

export function RadarScore({
  score,
  label,
  size = "md",
  showLabel = true,
  heading = "Radar",
}: RadarScoreProps) {
  const value = score == null || Number.isNaN(Number(score)) ? null : Math.round(Number(score));
  const styles = SIZE[size];
  const level = radarLevelFrom(score);
  const width = value == null ? 0 : Math.max(0, Math.min(100, value));

  return (
    <div className="min-w-[8rem]">
      {showLabel ? (
        <p className={cn("font-semibold uppercase tracking-[0.16em] text-zinc-500", styles.label)}>
          {heading}
        </p>
      ) : null}
      <RadarMark score={score} label={label} size={size} showRange className="mt-1" />
      <div
        className={cn("mt-2 overflow-hidden rounded-full bg-white/10", styles.bar)}
        role="meter"
        aria-label={heading}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value ?? undefined}
        aria-valuetext={value == null ? undefined : `${value} ${label}`}
      >
        <div
          className={cn(
            "h-full rounded-full",
            level === "breakout" && "bg-amber-200",
            level === "must_try" && "bg-amber-300",
            level === "try" && "bg-amber-400/80",
            level === "watch" && "bg-zinc-300",
            (level === "low_priority" || level === "ignore") && "bg-zinc-600",
          )}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}
