"use client";

import { useI18n } from "@/components/radar/language-provider";
import { cn } from "@/lib/utils";

export function AnalysisPendingBlock({ className }: { className?: string }) {
  const { t } = useI18n();

  return (
    <div
      className={cn(
        "rounded-xl border border-dashed border-white/15 bg-white/[0.02] px-4 py-3 text-sm text-zinc-400",
        className,
      )}
      role="status"
    >
      {t("trust.analysisPending")}
    </div>
  );
}
