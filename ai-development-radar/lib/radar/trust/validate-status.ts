import type { RadarCatalogItem, RadarRecommendation } from "@/lib/radar/types";
import type { RadarVideo } from "@/lib/youtube/types";
import { radarLevelFromScore } from "@/lib/radar/levels";
import { resolveDataConfidence } from "@/lib/radar/trust/confidence";
import { containsPlaceholderText } from "@/lib/radar/trust/content-quality";
import { toTrustInput, authoritativeScoreForItem } from "@/lib/radar/trust/display-score";
import { resolveScoreReadiness } from "@/lib/radar/trust/readiness";

export type StatusCombinationInput = {
  radarLevel?: string | null;
  scoreReadiness?: string | null;
  dataConfidence?: string | null;
  authoritativeScore?: number | null;
  isEditorPick?: boolean;
  isHomepageFeatured?: boolean;
};

export function assertValidStatusCombination(input: StatusCombinationInput): boolean {
  const { scoreReadiness: readiness, dataConfidence: confidence, radarLevel: level, authoritativeScore: authScore } = input;

  if (level === "breakout") {
    if (readiness !== "ready") return false;
    if (confidence === "incomplete") return false;
  }

  if (level === "must_try" && readiness === "unavailable" && authScore == null) {
    return false;
  }

  if ((input.isEditorPick || input.isHomepageFeatured) && confidence === "incomplete") {
    return false;
  }

  if ((input.isEditorPick || input.isHomepageFeatured) && readiness === "unavailable") {
    return false;
  }

  return true;
}

export function validateCatalogItemStatus(
  item: RadarCatalogItem,
  flags?: { editorPick?: boolean; homepage?: boolean },
): boolean {
  const trust = toTrustInput(item);
  const readiness = resolveScoreReadiness(trust);
  const confidence = resolveDataConfidence(trust);
  const displayScore = authoritativeScoreForItem(item);
  const level = displayScore != null ? radarLevelFromScore(displayScore) : "ignore";

  return assertValidStatusCombination({
    radarLevel: level,
    scoreReadiness: readiness,
    dataConfidence: confidence,
    authoritativeScore: displayScore,
    isEditorPick: flags?.editorPick,
    isHomepageFeatured: flags?.homepage,
  });
}

export function recommendationHasPlaceholder(pick: RadarRecommendation): boolean {
  return containsPlaceholderText(pick.summary, pick.reason, pick.name);
}

export function validateRecommendationPick(pick: RadarRecommendation): boolean {
  if (!pick.name?.trim()) return false;
  if (recommendationHasPlaceholder(pick)) return false;
  return true;
}

export function validateVideoTrust(item: RadarVideo): boolean {
  const trust = toTrustInput({
    type: "video",
    developer_relevance_score: item.developer_relevance_score,
    youtube_impact_score: item.youtube_impact_score,
    radar_score: item.radar_score,
  });
  const readiness = resolveScoreReadiness(trust);
  const confidence = resolveDataConfidence(trust);
  return readiness !== "unavailable" && confidence !== "incomplete";
}
