/**
 * Documented production scoring weights — single source for methodology page + CI audit.
 * Keep in sync with SQL comments in supabase/migrations and lib domain constants.
 */

import { NEWS_SCORE_WEIGHTS, NEWS_COMMUNITY_BONUS_CAP } from "@/lib/news/constants";
import { TOOL_SCORE_WEIGHTS } from "@/lib/tools/constants";
import {
  YOUTUBE_IMPACT_WEIGHTS,
  YOUTUBE_RADAR_WEIGHTS,
} from "@/lib/youtube/constants";

export const CATALOG_FAMILY_WEIGHTS = {
  repoMcpLlmSkill: { trend: 40, developerValue: 45, antiHype: 15 },
  video: { ...YOUTUBE_RADAR_WEIGHTS },
} as const;

export const METHODOLOGY_WEIGHTS = {
  toolScore: TOOL_SCORE_WEIGHTS,
  catalogFamily: CATALOG_FAMILY_WEIGHTS,
  newsImpact: NEWS_SCORE_WEIGHTS,
  newsCommunityBonusCap: NEWS_COMMUNITY_BONUS_CAP,
  youtubeImpact: YOUTUBE_IMPACT_WEIGHTS,
  youtubeRadar: YOUTUBE_RADAR_WEIGHTS,
} as const;

export type MethodologyWeightsSnapshot = typeof METHODOLOGY_WEIGHTS;

export function methodologyWeightsSnapshot(): MethodologyWeightsSnapshot {
  return METHODOLOGY_WEIGHTS;
}

export function sumWeightRecord(record: Record<string, number>): number {
  return Object.values(record).reduce((acc, value) => acc + value, 0);
}
