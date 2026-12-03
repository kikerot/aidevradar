import type { DataConfidence } from "@/lib/radar/trust/types";

/** Fail-closed breakout: exceptional growth / adoption signals for catalog families. */
export const CATALOG_BREAKOUT = {
  minScore: 95,
  minStarsGained: 50,
  minGrowthPct: 25,
} as const;

/** Homepage featured video: stricter than public listing floor (40). */
export const VIDEO_HOME_MIN_RELEVANCE = 50;

export const VIDEO_HOME_MIN_CONFIDENCE: DataConfidence = "medium";
