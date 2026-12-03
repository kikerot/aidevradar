export type {
  AnalysisStatus,
  DataConfidence,
  PublicationDecision,
  PublicationSurface,
  ScoreReadiness,
  TrustInput,
  TrustSnapshot,
} from "@/lib/radar/trust/types";

export { CATALOG_BREAKOUT, VIDEO_HOME_MIN_CONFIDENCE, VIDEO_HOME_MIN_RELEVANCE } from "@/lib/radar/trust/constants";
export { dataConfidence, resolveDataConfidence, confidenceRank } from "@/lib/radar/trust/confidence";
export { containsPlaceholderText, hasSubstantiveText } from "@/lib/radar/trust/content-quality";
export {
  authoritativeScoreForItem,
  canShowAuthoritativeBand,
  displayRadarScore,
  resolveTrustSnapshot,
  toTrustInput,
} from "@/lib/radar/trust/display-score";
export {
  filterFeaturedTools,
  isCatalogBreakout,
  isEditorialEligibleCatalogItem,
  isEditorialEligiblePick,
  isHomepageEligibleCatalogItem,
  isHomepageEligibleNews,
  isHomepageEligibleVideo,
  preferVerifiedTools,
  publicationDecision,
} from "@/lib/radar/trust/publication-gate";
export { resolveScoreReadiness, scoreReadiness } from "@/lib/radar/trust/readiness";
export {
  assertValidStatusCombination,
  recommendationHasPlaceholder,
  validateCatalogItemStatus,
  validateRecommendationPick,
  validateVideoTrust,
} from "@/lib/radar/trust/validate-status";
