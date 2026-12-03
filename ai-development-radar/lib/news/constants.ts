/** Keep in sync with SQL `public.news_impact_score` in supabase/migrations. */

export const NEWS_SCORE_WEIGHTS = {
  developerRelevance: 35,
  sourceAuthority: 25,
  technicalImpact: 25,
  novelty: 15,
} as const;

export const NEWS_SCORE_WEIGHT_TOTAL = 100;

export const NEWS_COMMUNITY_BONUS_CAP = 10;

export const NEWS_AUTHORITY_DEFAULTS = {
  official: 95,
  specialist: 80,
  general: 55,
  community: 25,
  unknown: 20,
} as const;

export const NEWS_LISTING_FLOOR = 60;
export const NEWS_INDEXABLE_FLOOR = 60;
export const NEWS_BREAKOUT_SCORE = 95;

export const NEWS_FRESHNESS_HOURS = 72;
export const NEWS_TOP_STORY_HOURS = 48;
export const NEWS_LISTING_DAYS = 7;
export const NEWS_CLUSTER_WINDOW_HOURS = 12;
export const NEWS_PAGE_SIZE = 20;
export const NEWS_RECENCY_HALF_LIFE_HOURS = 24;

export const NEWS_CATEGORY_SLUGS = [
  "ai-hardware",
  "developer-platforms",
  "ai-infrastructure",
  "agents-standards",
  "cloud-ai",
  "ai-security",
  "open-source",
  "industry",
  "research-to-production",
  "developer-tools",
  "other-technical",
] as const;

export type NewsCategorySlug = (typeof NEWS_CATEGORY_SLUGS)[number];

export const NEWS_RADAR_STATUSES = [
  "ignore",
  "low_priority",
  "watch",
  "important",
  "must_know",
  "breakout",
] as const;

export type NewsRadarStatus = (typeof NEWS_RADAR_STATUSES)[number];

export const NEWS_SOURCE_ROLES = [
  "PRIMARY",
  "DISCOVERY",
  "ANALYSIS",
  "COMMUNITY",
] as const;

export type NewsSourceRole = (typeof NEWS_SOURCE_ROLES)[number];
