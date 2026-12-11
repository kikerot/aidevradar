"use client";

import { useI18n } from "@/components/radar/language-provider";
import type { DataConfidence } from "@/lib/radar/trust/types";
import { cn } from "@/lib/utils";

const CONFIDENCE_STYLE: Record<DataConfidence, string> = {
  high: "border-success/30 bg-success/10 text-success",
  medium: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-200",
  low: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-200",
  incomplete: "border-outline-variant bg-surface-container-low text-on-surface-variant",
};

export function DataConfidenceBadge({
  level,
  className,
}: {
  level: DataConfidence;
  className?: string;
}) {
  const { t } = useI18n();
  const label = t(`trust.confidence.${level}`);

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]",
        CONFIDENCE_STYLE[level],
        className,
      )}
      title={label}
      aria-label={label}
    >
      {label}
    </span>
  );
}
