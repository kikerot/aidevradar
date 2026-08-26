import {
  NEWS_LISTING_FLOOR,
  NEWS_RECENCY_HALF_LIFE_HOURS,
  NEWS_TOP_STORY_HOURS,
} from "@/lib/news/constants";

export function hoursSincePublished(
  publishedAt: Date | string | null | undefined,
  now: Date = new Date(),
): number | null {
  if (publishedAt == null) return null;
  const d = typeof publishedAt === "string" ? new Date(publishedAt) : publishedAt;
  if (Number.isNaN(d.getTime())) return null;
  return Math.max(0, (now.getTime() - d.getTime()) / 3_600_000);
}

/** Half-life 24h: factor = 2^(-age_h/24). Does not mutate stored impact. */
export function recencyFactor(ageHours: number): number {
  if (!Number.isFinite(ageHours) || ageHours < 0) return 0;
  return 2 ** (-ageHours / NEWS_RECENCY_HALF_LIFE_HOURS);
}

export function newsRankKey(impact: number, ageHours: number): number {
  return impact * recencyFactor(ageHours);
}

export type TopNewsCandidate = {
  id: string;
  newsImpact: number;
  publishedAt: Date | string;
  isBreakout: boolean;
  summaryEs?: string | null;
  summaryEn?: string | null;
  whyItMattersEs?: string | null;
  whyItMattersEn?: string | null;
  primaryUrl?: string | null;
};

export function isEditorialComplete(c: {
  summaryEs?: string | null;
  summaryEn?: string | null;
  whyItMattersEs?: string | null;
  whyItMattersEn?: string | null;
}): boolean {
  return Boolean(
    c.summaryEs?.trim() &&
      c.summaryEn?.trim() &&
      c.whyItMattersEs?.trim() &&
      c.whyItMattersEn?.trim(),
  );
}

export function isTopStoryEligible(
  c: TopNewsCandidate,
  now: Date = new Date(),
  maxAgeHours: number = NEWS_TOP_STORY_HOURS,
): boolean {
  if (c.newsImpact < NEWS_LISTING_FLOOR) return false;
  if (!c.primaryUrl?.trim()) return false;
  if (!isEditorialComplete(c)) return false;
  const age = hoursSincePublished(c.publishedAt, now);
  if (age == null || age > maxAgeHours) return false;
  return true;
}

/** Prefer breakout, then rank_key. Exactly one or null. */
export function pickTopNewsCandidate(
  candidates: TopNewsCandidate[],
  now: Date = new Date(),
  maxAgeHours: number = NEWS_TOP_STORY_HOURS,
): TopNewsCandidate | null {
  const eligible = candidates.filter((c) => isTopStoryEligible(c, now, maxAgeHours));
  if (!eligible.length) return null;
  eligible.sort((a, b) => {
    if (a.isBreakout !== b.isBreakout) return a.isBreakout ? -1 : 1;
    const ageA = hoursSincePublished(a.publishedAt, now) ?? 9999;
    const ageB = hoursSincePublished(b.publishedAt, now) ?? 9999;
    return newsRankKey(b.newsImpact, ageB) - newsRankKey(a.newsImpact, ageA);
  });
  return eligible[0] ?? null;
}
