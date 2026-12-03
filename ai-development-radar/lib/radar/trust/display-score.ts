import type { RadarCatalogItem } from "@/lib/radar/types";
import type { TrustInput, TrustSnapshot, AnalysisStatus } from "@/lib/radar/trust/types";
import { resolveDataConfidence } from "@/lib/radar/trust/confidence";
import { resolveScoreReadiness } from "@/lib/radar/trust/readiness";

function normalizeAnalysisStatus(value: string | null | undefined): AnalysisStatus {
  if (value === "complete" || value === "pending" || value === "failed") return value;
  return "pending";
}

export function toTrustInput(item: Partial<RadarCatalogItem> & { type: string }): TrustInput {
  return {
    type: item.type,
    trend_score: item.trend_score,
    developer_value_score: item.developer_value_score,
    hype_risk: item.hype_risk,
    youtube_impact_score: item.youtube_impact_score,
    developer_relevance_score: item.developer_relevance_score,
    adoption_score: item.adoption_score,
    updates_score: item.updates_score,
    price_value_score: item.price_value_score,
    maturity_score: item.maturity_score,
    community_score: item.community_score,
    documentation_score: item.documentation_score,
    radar_score: item.radar_score,
    verification_status: item.verification_status,
    analysis_status: item.analysis_status,
    ai_summary: item.ai_summary,
    description: item.description,
    why_it_matters: item.why_it_matters,
    score_readiness: item.score_readiness,
    data_confidence: item.data_confidence,
    authoritative_radar_score: item.authoritative_radar_score,
  };
}

export function resolveTrustSnapshot(input: TrustInput): TrustSnapshot {
  const scoreReadiness = resolveScoreReadiness(input);
  const dataConfidence = resolveDataConfidence(input);
  const legacyScore = input.radar_score ?? null;
  const authoritativeScore =
    input.authoritative_radar_score ??
    (scoreReadiness === "ready" && legacyScore != null ? legacyScore : null);

  return {
    scoreReadiness,
    dataConfidence,
    authoritativeScore,
    legacyScore,
    analysisStatus: normalizeAnalysisStatus(input.analysis_status),
  };
}

export function authoritativeScoreForItem(item: Partial<RadarCatalogItem>): number | null {
  if (item.authoritative_radar_score != null && Number.isFinite(Number(item.authoritative_radar_score))) {
    return Number(item.authoritative_radar_score);
  }
  const snapshot = resolveTrustSnapshot(toTrustInput(item as RadarCatalogItem));
  return snapshot.authoritativeScore;
}

export function displayRadarScore(item: Partial<RadarCatalogItem>): number | null {
  return authoritativeScoreForItem(item);
}

export function canShowAuthoritativeBand(item: Partial<RadarCatalogItem>): boolean {
  const snapshot = resolveTrustSnapshot(toTrustInput(item as RadarCatalogItem));
  return snapshot.scoreReadiness !== "unavailable" && snapshot.authoritativeScore != null;
}
