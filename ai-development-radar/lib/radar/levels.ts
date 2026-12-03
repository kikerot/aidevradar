import type { RadarLevel, RadarRecommendationType } from "@/lib/radar/types";
import { YOUTUBE_BREAKOUT } from "@/lib/youtube/constants";

import { CATALOG_BREAKOUT } from "@/lib/radar/trust/constants";

export const RADAR_LEVELS: RadarLevel[] = [
  "ignore",
  "low_priority",
  "watch",
  "try",
  "must_try",
  "breakout",
];

export const RADAR_LEVEL_SAMPLE_SCORE: Record<RadarLevel, number> = {
  ignore: 20,
  low_priority: 50,
  watch: 68,
  try: 84,
  must_try: 92,
  breakout: 97,
};

export const RADAR_LEVEL_RANGE: Record<RadarLevel, string> = {
  ignore: "0–39",
  low_priority: "40–59",
  watch: "60–74",
  try: "75–89",
  must_try: "90–94",
  breakout: "95–100",
};

/** Custom illustrations from /icons. Filename 49-59.png covers the 40–59 band. */
export const RADAR_LEVEL_ICON: Record<RadarLevel, string> = {
  ignore: "/radar-levels/0-39.png",
  low_priority: "/radar-levels/49-59.png",
  watch: "/radar-levels/60-74.png",
  try: "/radar-levels/75-89.png",
  must_try: "/radar-levels/90-94.png",
  breakout: "/radar-levels/95-100.png",
};

export const RADAR_LEVEL_MESSAGE_KEY: Record<RadarLevel, string> = {
  ignore: "radar.ignore",
  low_priority: "radar.lowPriority",
  watch: "radar.watch",
  try: "radar.try",
  must_try: "radar.mustTry",
  breakout: "radar.breakout",
};

export const RADAR_LEVEL_HINT_KEY: Record<RadarLevel, string> = {
  ignore: "legend.ignoreHint",
  low_priority: "legend.lowHint",
  watch: "legend.watchHint",
  try: "legend.tryHint",
  must_try: "legend.mustHint",
  breakout: "legend.breakoutHint",
};

export type BreakoutSignals = {
  growthPercentage?: number | null;
  starsGained?: number | null;
  isNew?: boolean;
  priceDropPct?: number | null;
  viewsPerHour?: number | null;
  acceleration?: number | null;
  channelRelativePerformance?: number | null;
  engagementRate?: number | null;
};

export function radarLevelFromScore(score: number | null | undefined): RadarLevel {
  if (score == null || Number.isNaN(Number(score))) return "ignore";
  const n = Number(score);
  if (n >= 95) return "breakout";
  if (n >= 90) return "must_try";
  if (n >= 75) return "try";
  if (n >= 60) return "watch";
  if (n >= 40) return "low_priority";
  return "ignore";
}

export {
  isToolBreakout,
  type ToolBreakoutSignals,
} from "@/lib/tools/breakout";

export {
  isNewsBreakout,
  type NewsBreakoutFlags,
} from "@/lib/news/breakout";

export {
  newsRadarStatusFromScore,
  NEWS_STATUS_MESSAGE_KEY,
  newsStatusIconKey,
} from "@/lib/news/status";

export function isBreakout(score: number | null | undefined, signals?: BreakoutSignals): boolean {
  if (radarLevelFromScore(score) !== "breakout") return false;
  if (!signals) return false;

  const hasVideoSignals =
    signals.viewsPerHour != null ||
    signals.acceleration != null ||
    signals.channelRelativePerformance != null ||
    signals.engagementRate != null;

  if (hasVideoSignals) {
    return (
      (signals.viewsPerHour ?? 0) >= YOUTUBE_BREAKOUT.viewsPerHour ||
      (signals.acceleration ?? 0) >= YOUTUBE_BREAKOUT.acceleration ||
      (signals.channelRelativePerformance ?? 0) >= YOUTUBE_BREAKOUT.channelMultiplier ||
      (signals.engagementRate ?? 0) >= YOUTUBE_BREAKOUT.engagementRate
    );
  }

  if (signals.isNew === true) return true;
  if ((signals.starsGained ?? 0) >= CATALOG_BREAKOUT.minStarsGained) return true;
  if ((signals.growthPercentage ?? 0) >= CATALOG_BREAKOUT.minGrowthPct) return true;
  if ((signals.priceDropPct ?? 0) <= -CATALOG_BREAKOUT.minGrowthPct) return true;

  return false;
}

export function radarLevelFrom(
  score?: number | null,
  priority?: string | null,
): RadarLevel {
  if (score != null && Number.isFinite(Number(score))) {
    return radarLevelFromScore(score);
  }
  switch (priority) {
    case "breakout":
      return "breakout";
    case "must_try":
      return "must_try";
    case "try":
      return "try";
    case "watch":
      return "watch";
    case "low_priority":
      return "low_priority";
    default:
      return "ignore";
  }
}

export function radarLevelMessageKey(
  priority?: string | null,
  score?: number | null,
): string {
  return RADAR_LEVEL_MESSAGE_KEY[radarLevelFrom(score, priority)];
}

export const VIDEO_LEVEL_MESSAGE_KEY: Record<RadarLevel, string> = {
  ignore: "radar.ignore",
  low_priority: "radar.optional",
  watch: "radar.videoWatch",
  try: "radar.mustWatch",
  must_try: "radar.mustWatch",
  breakout: "radar.breakout",
};

export function videoLevelMessageKey(
  priority?: string | null,
  score?: number | null,
  isBreakoutVideo?: boolean | null,
): string {
  const level = radarLevelFrom(score, priority);
  if (level === "breakout" && isBreakoutVideo === false) {
    return VIDEO_LEVEL_MESSAGE_KEY.must_try;
  }
  return VIDEO_LEVEL_MESSAGE_KEY[level];
}

export function hypeBand(hype: number | null | undefined): "low" | "medium" | "high" | null {
  if (hype == null || Number.isNaN(Number(hype))) return null;
  const n = Number(hype);
  if (n < 40) return "low";
  if (n < 70) return "medium";
  return "high";
}

export type { RadarLevel, RadarRecommendationType };
