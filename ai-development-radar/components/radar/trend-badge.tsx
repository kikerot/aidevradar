import { ArrowUp, Flame, Minus, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TrendStatus } from "@/lib/radar/types";

const STYLES: Record<TrendStatus, string> = {
  exploding: "border-amber-300/30 text-amber-200",
  trending: "border-white/15 text-zinc-200",
  rising: "border-white/10 text-zinc-300",
  stable: "border-white/10 text-zinc-500",
};

const ICONS: Record<TrendStatus, typeof Flame> = {
  exploding: Flame,
  trending: TrendingUp,
  rising: ArrowUp,
  stable: Minus,
};

export function TrendBadge({
  status,
  label,
}: {
  status?: TrendStatus | null;
  label: string;
}) {
  if (!status) return null;
  const Icon = ICONS[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em]",
        STYLES[status],
      )}
    >
      <Icon className="size-3" aria-hidden />
      {label}
    </span>
  );
}
