/** Keep in sync with SQL `public.tool_radar_score` in supabase/migrations. */

export const TOOL_SCORE_WEIGHTS = {
  usefulness: 30,
  adoption: 20,
  updates: 15,
  priceValue: 15,
  maturity: 10,
  community: 5,
  documentation: 5,
} as const;

export const TOOL_SCORE_WEIGHT_TOTAL = 100;

export const VERIFICATION_WINDOWS_DAYS = {
  verifiedMax: 7,
  recentlyVerifiedMax: 21,
} as const;

export const VERIFICATION_STATUSES = [
  "VERIFIED",
  "RECENTLY_VERIFIED",
  "STALE",
  "UNVERIFIED",
  "SOURCE_UNAVAILABLE",
] as const;

export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const PRICING_LABELS = [
  "FREE",
  "FREE_WITH_LIMITS",
  "FREE_TRIAL",
  "OPEN_SOURCE",
  "SELF_HOSTED_FREE",
  "BYOK",
  "PAID_ONLY",
  "ENTERPRISE",
  "UNKNOWN",
] as const;

export type PricingLabel = (typeof PRICING_LABELS)[number];

export const TOOL_EVENT_TYPES = [
  "PRICE_INCREASE",
  "PRICE_DECREASE",
  "FREE_LIMIT_INCREASE",
  "FREE_LIMIT_DECREASE",
  "NEW_FREE_PLAN",
  "FREE_PLAN_REMOVED",
  "NEW_PAID_PLAN",
  "PLAN_REMOVED",
  "PLAN_RENAMED",
  "FREE_TRIAL_ADDED",
  "FREE_TRIAL_REMOVED",
  "TRIAL_CHANGED",
  "FEATURE_RELEASE",
  "MAJOR_RELEASE",
  "LICENSING_CHANGE",
  "OPEN_SOURCE_CHANGE",
  "SELF_HOSTING_CHANGE",
  "BYOK_CHANGE",
  "PRODUCT_RENAME",
  "ACQUISITION",
  "DEPRECATION",
  "OTHER",
] as const;

export type ToolEventType = (typeof TOOL_EVENT_TYPES)[number];

export const TOOL_SOURCE_TYPES = [
  "homepage",
  "pricing",
  "docs",
  "changelog",
  "release_notes",
  "github",
  "status",
] as const;

export type ToolSourceType = (typeof TOOL_SOURCE_TYPES)[number];
