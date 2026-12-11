import { cn } from "@/lib/utils";

export function Metric({
  label,
  value,
  hint,
  className,
}: {
  label: string;
  value: string;
  hint?: string;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <p className="text-[11px] uppercase tracking-[0.14em] text-on-surface-variant">{label}</p>
      <p className="mt-1 font-mono text-lg text-on-surface">{value}</p>
      {hint ? <p className="mt-0.5 text-xs text-on-surface-variant">{hint}</p> : null}
    </div>
  );
}
