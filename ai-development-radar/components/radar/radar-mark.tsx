import { cn } from "@/lib/utils";
import { RadarLevelIcon } from "@/components/radar/radar-level-icon";
import { radarLevelFrom } from "@/lib/radar/levels";

const SIZE = {
  xs: { value: "text-sm", label: "text-[9px]", gap: "gap-1.5", icon: "xs" },
  sm: { value: "text-base", label: "text-[10px]", gap: "gap-1.5", icon: "sm" },
  md: { value: "text-3xl", label: "text-[11px]", gap: "gap-2", icon: "md" },
  lg: { value: "text-5xl", label: "text-xs", gap: "gap-3", icon: "lg" },
} as const;

export function RadarMark({
  score,
  label,
  size = "md",
  layout = "row",
  showRange = false,
  className,
}: {
  score: number | null | undefined;
  label: string;
  size?: keyof typeof SIZE;
  layout?: "row" | "stack";
  showRange?: boolean;
  className?: string;
}) {
  const value = score == null || Number.isNaN(Number(score)) ? null : Math.round(Number(score));
  const styles = SIZE[size];
  const level = radarLevelFrom(score);

  if (value == null) {
    return <span className={cn("font-mono text-on-surface-variant", className)}>—</span>;
  }

  return (
    <div
      className={cn(
        "min-w-0",
        layout === "stack" ? "flex flex-col items-center text-center" : "flex items-center",
        styles.gap,
        className,
      )}
    >
      <RadarLevelIcon score={score} size={styles.icon} alt={label} />
      <div className={layout === "stack" ? "" : "min-w-0"}>
        <p className={cn("font-mono tracking-tight text-on-surface", styles.value)}>
          {value == null ? "—" : value}
          {showRange ? <span className="text-sm font-normal text-on-surface-variant"> / 100</span> : null}
        </p>
        <p
          className={cn(
            "whitespace-nowrap font-semibold uppercase tracking-[0.14em]",
            styles.label,
            level === "breakout" && "text-beam-glow",
            level === "must_try" && "text-signal",
            level === "try" && "text-on-surface",
            (level === "watch" || level === "low_priority" || level === "ignore") && "text-on-surface-variant",
          )}
        >
          {label}
        </p>
      </div>
    </div>
  );
}
