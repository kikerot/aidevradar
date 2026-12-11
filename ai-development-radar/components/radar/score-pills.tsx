"use client";

import { AlertTriangle, Star, TrendingUp } from "lucide-react";
import { RadarMark } from "@/components/radar/radar-mark";
import { AnalysisPendingBlock } from "@/components/radar/trust/analysis-pending-block";
import { DataConfidenceBadge } from "@/components/radar/trust/data-confidence-badge";
import { ScoreReadinessLabel } from "@/components/radar/trust/score-readiness-label";
import { radarMessageKey } from "@/lib/i18n";
import { useI18n } from "@/components/radar/language-provider";
import type { RadarCatalogItem } from "@/lib/radar/types";
import {
  canShowAuthoritativeBand,
  displayRadarScore,
  resolveTrustSnapshot,
  toTrustInput,
} from "@/lib/radar/trust/display-score";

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
    <div className="min-w-[108px] rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2">
      <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-on-surface-variant">
        <Icon className="size-3" aria-hidden />
        {label}
      </p>
      <p className="font-mono text-xl text-on-surface">
        {value == null ? "—" : Math.round(Number(value))}
        <span className="text-sm text-on-surface-variant"> / 100</span>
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
  item,
}: {
  trend?: number | null;
  value?: number | null;
  hype?: number | null;
  radar?: number | null;
  priority?: string | null;
  item?: Partial<RadarCatalogItem> & { type: string };
}) {
  const { t } = useI18n();
  const trustItem = item ?? { type: "repo", trend_score: trend, developer_value_score: value, hype_risk: hype, radar_score: radar, radar_priority: priority };
  const snapshot = resolveTrustSnapshot(toTrustInput(trustItem as RadarCatalogItem));
  const displayScore = item ? displayRadarScore(item) : radar;
  const showBand = item ? canShowAuthoritativeBand(item) : displayScore != null;

  return (
    <div className="flex flex-wrap items-stretch gap-3">
      <MetricPill label={t("scores.trend")} value={trend} icon={TrendingUp} />
      <MetricPill label={t("scores.value")} value={value} icon={Star} />
      <MetricPill label={t("scores.hypeRisk")} value={hype} icon={AlertTriangle} />
      <div className="min-w-[148px] rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2">
        <p className="text-[11px] uppercase tracking-wider text-on-surface-variant">{t("scores.radar")}</p>
        {showBand ? (
          <RadarMark
            score={displayScore}
            label={t(radarMessageKey(priority, displayScore))}
            size="sm"
            className="mt-1"
          />
        ) : (
          <AnalysisPendingBlock className="mt-1 border-0 bg-transparent px-0 py-1 text-xs" />
        )}
        {item ? (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <ScoreReadinessLabel readiness={snapshot.scoreReadiness} />
            <DataConfidenceBadge level={snapshot.dataConfidence} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
