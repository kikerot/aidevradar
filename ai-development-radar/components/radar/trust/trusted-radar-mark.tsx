"use client";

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

type TrustedRadarMarkProps = {
  item: Partial<RadarCatalogItem> & { type: string };
  showTrustMeta?: boolean;
  label?: string;
  size?: "xs" | "sm" | "md" | "lg";
  layout?: "row" | "stack";
  showRange?: boolean;
  className?: string;
};

export function TrustedRadarMark({
  item,
  showTrustMeta = false,
  label,
  ...markProps
}: TrustedRadarMarkProps) {
  const { t } = useI18n();
  const snapshot = resolveTrustSnapshot(toTrustInput(item as RadarCatalogItem));
  const displayScore = displayRadarScore(item);
  const showBand = canShowAuthoritativeBand(item);
  const resolvedLabel =
    label ??
    (showBand
      ? t(radarMessageKey(item.radar_priority, displayScore))
      : snapshot.scoreReadiness === "preliminary"
        ? t("trust.readiness.preliminary")
        : t("trust.scoreUnavailable"));

  if (!showBand && snapshot.scoreReadiness === "unavailable") {
    return (
      <div className="space-y-1">
        <AnalysisPendingBlock className="px-2 py-1.5 text-xs" />
        {showTrustMeta ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <DataConfidenceBadge level={snapshot.dataConfidence} />
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <RadarMark score={showBand ? displayScore : null} label={resolvedLabel} {...markProps} />
      {showTrustMeta ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <ScoreReadinessLabel readiness={snapshot.scoreReadiness} />
          <DataConfidenceBadge level={snapshot.dataConfidence} />
        </div>
      ) : null}
    </div>
  );
}
