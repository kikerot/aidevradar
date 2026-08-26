import {
  NEWS_AUTHORITY_DEFAULTS,
  NEWS_COMMUNITY_BONUS_CAP,
  NEWS_SCORE_WEIGHTS,
  NEWS_SCORE_WEIGHT_TOTAL,
} from "@/lib/news/constants";

export type NewsScoreComponents = {
  developerRelevance: number;
  sourceAuthority: number;
  technicalImpact: number;
  novelty: number;
};

export function newsScoreWeightsTotal(): number {
  return (
    NEWS_SCORE_WEIGHTS.developerRelevance +
    NEWS_SCORE_WEIGHTS.sourceAuthority +
    NEWS_SCORE_WEIGHTS.technicalImpact +
    NEWS_SCORE_WEIGHTS.novelty
  );
}

function clampComponent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

/** log_cap(x, cap) = 100 * log(1+x) / log(1+cap) */
export function logCap(x: number, cap: number): number {
  if (!Number.isFinite(x) || x <= 0) return 0;
  if (!Number.isFinite(cap) || cap <= 0) return 0;
  return (100 * Math.log(1 + x)) / Math.log(1 + cap);
}

/**
 * Age-normalized community bonus 0–10.
 * High points/hour beats stale high points.
 */
export function communityBonus(input: {
  hnPoints: number | null | undefined;
  hnComments: number | null | undefined;
  ageHours: number | null | undefined;
}): number {
  const age = Math.max(Number(input.ageHours) || 0, 0.5);
  const pts = Math.max(0, Number(input.hnPoints) || 0);
  const comments = Math.max(0, Number(input.hnComments) || 0);
  const ptsH = pts / age;
  const cmtH = comments / age;
  const mix = 0.7 * logCap(ptsH, 80) + 0.3 * logCap(cmtH, 40);
  const bonus = Math.min(NEWS_COMMUNITY_BONUS_CAP, 0.1 * mix);
  return Math.round(bonus * 100) / 100;
}

/** Composite News Impact 0–100. LLM must not compute this. */
export function newsImpactScore(
  parts: NewsScoreComponents,
  bonus: number = 0,
): number {
  const w = NEWS_SCORE_WEIGHTS;
  const base =
    (clampComponent(parts.developerRelevance) * w.developerRelevance +
      clampComponent(parts.sourceAuthority) * w.sourceAuthority +
      clampComponent(parts.technicalImpact) * w.technicalImpact +
      clampComponent(parts.novelty) * w.novelty) /
    NEWS_SCORE_WEIGHT_TOTAL;
  const cappedBonus = Math.min(
    NEWS_COMMUNITY_BONUS_CAP,
    Math.max(0, Number.isFinite(bonus) ? bonus : 0),
  );
  return Math.round(Math.min(100, base + cappedBonus) * 100) / 100;
}

export function authorityScoreForTier(
  tier: keyof typeof NEWS_AUTHORITY_DEFAULTS | string | null | undefined,
): number {
  if (!tier) return NEWS_AUTHORITY_DEFAULTS.unknown;
  if (tier in NEWS_AUTHORITY_DEFAULTS) {
    return NEWS_AUTHORITY_DEFAULTS[tier as keyof typeof NEWS_AUTHORITY_DEFAULTS];
  }
  return NEWS_AUTHORITY_DEFAULTS.unknown;
}
