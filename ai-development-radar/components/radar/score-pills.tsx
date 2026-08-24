"use client";

import { AlertTriangle, Star, TrendingUp } from "lucide-react";
import { RadarMark } from "@/components/radar/radar-mark";
import { radarMessageKey } from "@/lib/i18n";
import { useI18n } from "@/components/radar/language-provider";

function MetricPill({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value?: number | null;
  icon: typeof Star;
}) {
  return (
    <div className="min-w-[108px] rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
      <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-zinc-500">
        <Icon className="size-3" aria-hidden />
        {label}
      </p>
      <p className="font-mono text-xl text-zinc-50">
        {value == null ? "—" : Math.round(Number(value))}
        <span className="text-sm text-zinc-500"> / 100</span>
      </p>
    </div>
  );
}

export function ScorePills({
  trend,
  value,
  hype,
  radar,
  priority,
}: {
  trend?: number | null;
  value?: number | null;
  hype?: number | null;
  radar?: number | null;
  priority?: string | null;
}) {
  const { t } = useI18n();

  return (
    <div className="flex flex-wrap items-stretch gap-3">
      <MetricPill label={t("scores.trend")} value={trend} icon={TrendingUp} />
      <MetricPill label={t("scores.value")} value={value} icon={Star} />
      <MetricPill label={t("scores.hypeRisk")} value={hype} icon={AlertTriangle} />
      <div className="min-w-[148px] rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
        <p className="text-[11px] uppercase tracking-wider text-zinc-500">{t("scores.radar")}</p>
        <RadarMark
          score={radar}
          label={t(radarMessageKey(priority, radar))}
          size="sm"
          className="mt-1"
        />
      </div>
    </div>
  );
}
