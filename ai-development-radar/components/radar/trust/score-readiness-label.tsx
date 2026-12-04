"use client";

import { useI18n } from "@/components/radar/language-provider";
import type { ScoreReadiness } from "@/lib/radar/trust/types";
import { cn } from "@/lib/utils";

export function ScoreReadinessLabel({
  readiness,
  className,
}: {
  readiness: ScoreReadiness;
  className?: string;
}) {
  const { t } = useI18n();
  const label = t(`trust.readiness.${readiness}`);

  return (
    <span
      className={cn(
        "text-[10px] font-semibold uppercase tracking-[0.12em]",
        readiness === "ready" && "text-success",
        readiness === "preliminary" && "text-primary",
        readiness === "unavailable" && "text-on-surface-variant",
        className,
      )}
      aria-label={label}
    >
      {label}
    </span>
  );
}
