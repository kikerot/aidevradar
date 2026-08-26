import {
  NEWS_BREAKOUT_SCORE,
  NEWS_INDEXABLE_FLOOR,
  NEWS_LISTING_FLOOR,
  NEWS_RADAR_STATUSES,
  type NewsRadarStatus,
} from "@/lib/news/constants";
import { isNewsBreakout, type NewsBreakoutFlags } from "@/lib/news/breakout";

export type { NewsRadarStatus };
export { NEWS_RADAR_STATUSES };
export function newsRadarStatusFromScore(
  score: number | null | undefined,
  isBreakoutFlag: boolean = false,
): NewsRadarStatus {
  if (score == null || Number.isNaN(Number(score))) return "ignore";
  const n = Number(score);
  if (n >= NEWS_BREAKOUT_SCORE && isBreakoutFlag) return "breakout";
  if (n >= 90) return "must_know";
  if (n >= 75) return "important";
  if (n >= 60) return "watch";
  if (n >= 40) return "low_priority";
  return "ignore";
}

export function newsSeoEligible(input: {
  newsImpact: number;
  summaryEs?: string | null;
  summaryEn?: string | null;
  whyItMattersEs?: string | null;
  whyItMattersEn?: string | null;
  primaryUrl?: string | null;
}): boolean {
  if (input.newsImpact < NEWS_INDEXABLE_FLOOR) return false;
  if (!input.primaryUrl?.trim()) return false;
  return Boolean(
    input.summaryEs?.trim() &&
      input.summaryEn?.trim() &&
      input.whyItMattersEs?.trim() &&
      input.whyItMattersEn?.trim(),
  );
}

export function isNewsListed(impact: number, status: NewsRadarStatus): boolean {
  return impact >= NEWS_LISTING_FLOOR && status !== "ignore";
}

export function resolveNewsBreakout(
  score: number,
  flags: NewsBreakoutFlags | null | undefined,
): boolean {
  return isNewsBreakout(score, flags);
}

/** Map News status → existing icon band keys (Must Know reuses must_try art). */
export function newsStatusIconKey(
  status: NewsRadarStatus,
): "ignore" | "low_priority" | "watch" | "try" | "must_try" | "breakout" {
  switch (status) {
    case "important":
      return "try";
    case "must_know":
      return "must_try";
    default:
      return status;
  }
}

export const NEWS_STATUS_MESSAGE_KEY: Record<NewsRadarStatus, string> = {
  ignore: "radar.ignore",
  low_priority: "radar.lowPriority",
  watch: "radar.watch",
  important: "news.status.important",
  must_know: "news.status.mustKnow",
  breakout: "radar.breakout",
};
