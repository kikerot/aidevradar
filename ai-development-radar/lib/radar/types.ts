import type { RadarType } from "@/lib/site";
import type { RadarVideo } from "@/lib/youtube/types";

export type { RadarType };

export type RadarRecommendationType =
  | "breakout"
  | "must_try"
  | "try"
  | "watch"
  | "low_priority"
  | "ignore";

export type RadarLevel = RadarRecommendationType;

export type SkillProfile = {
  skill_topic: string | null;
  skill_systems: string[];
  ai_summary_es: string | null;
  why_it_matters_es: string | null;
  main_use_cases_es: string[] | null;
};

export type TrendStatus = "exploding" | "trending" | "rising" | "stable";

export type InstallDifficulty = "easy" | "medium" | "advanced";

export type ScoreReadiness = "ready" | "preliminary" | "unavailable";
export type DataConfidence = "high" | "medium" | "low" | "incomplete";
export type AnalysisStatus = "complete" | "pending" | "failed";

export type RadarCatalogItem = {
  id: string;
  name: string;
  type: RadarType;
  source: string | null;
  url: string | null;
  slug: string | null;
  seo_title: string | null;
  seo_description: string | null;
  seo_indexable: boolean;
  content_updated_at: string | null;
  description: string | null;
  ai_summary: string | null;
  ai_summary_es?: string | null;
  why_it_matters: string | null;
  why_it_matters_es?: string | null;
  main_use_cases: string[] | null;
  main_use_cases_es?: string[] | null;
  category: string | null;
  skill_topic?: string | null;
  skill_systems?: string[] | null;
  stars: number | null;
  forks: number | null;
  installs: number | null;
  language: string | null;
  provider: string | null;
  context_length: number | null;
  price_input: number | null;
  price_output: number | null;
  is_free: boolean | null;
  supports_tools: boolean | null;
  supports_reasoning: boolean | null;
  supports_structured_outputs: boolean | null;
  recommendation: string | null;
  recommendation_reason?: string | null;
  first_seen: string | null;
  external_id: string | null;
  canonical_slug: string | null;
  install_url: string | null;
  version: string | null;
  is_remote: boolean | null;
  trend_score: number | null;
  developer_value_score: number | null;
  hype_risk: number | null;
  radar_score: number | null;
  radar_priority: string | null;
  stars_gained: number | null;
  stars_growth_percentage: number | null;
  installs_gained: number | null;
  installs_growth_percentage: number | null;
  weekly_rank: number | null;
  price_input_per_million: number | null;
  price_output_per_million: number | null;
  video_id?: string | null;
  channel_id?: string | null;
  channel_name?: string | null;
  thumbnail_url?: string | null;
  duration_seconds?: number | null;
  views?: number | null;
  likes?: number | null;
  comments?: number | null;
  views_per_hour?: number | null;
  channel_baseline_views?: number | null;
  channel_relative_performance?: number | null;
  youtube_impact_score?: number | null;
  developer_relevance_score?: number | null;
  video_format?: string | null;
  published_at?: string | null;
  is_breakout?: boolean | null;
  best_explanation?: boolean | null;
  video_recommendation?: string | null;
  engagement_rate?: number | null;
  views_gained?: number | null;
  growth_velocity?: number | null;
  acceleration?: number | null;
  short_description?: string | null;
  pricing_url?: string | null;
  docs_url?: string | null;
  changelog_url?: string | null;
  github_url?: string | null;
  official_domain?: string | null;
  pricing_labels?: string[] | null;
  free_available?: boolean | null;
  free_type?: string | null;
  free_plan_name?: string | null;
  free_limit_value?: number | null;
  free_limit_unit?: string | null;
  free_limit_period?: string | null;
  free_limit_text?: string | null;
  cheapest_paid_price?: number | null;
  cheapest_paid_currency?: string | null;
  cheapest_paid_period?: string | null;
  self_hosted?: boolean | null;
  byok?: boolean | null;
  is_open_source?: boolean | null;
  pricing_verified_at?: string | null;
  pricing_source_url?: string | null;
  last_changed_at?: string | null;
  logo_url?: string | null;
  hero_image_url?: string | null;
  hero_color?: string | null;
  requires_payment_method?: boolean | null;
  free_limit_notes?: string | null;
  publish_status?: "candidate" | "published" | "rejected" | string | null;
  needs_review?: boolean | null;
  verification_status?: string | null;
  adoption_score?: number | null;
  updates_score?: number | null;
  price_value_score?: number | null;
  maturity_score?: number | null;
  community_score?: number | null;
  documentation_score?: number | null;
  analysis_status?: AnalysisStatus | string | null;
  score_readiness?: ScoreReadiness | string | null;
  data_confidence?: DataConfidence | string | null;
  authoritative_radar_score?: number | null;
};

export type ToolCategoryRow = {
  slug: string;
  label_en: string;
  label_es: string;
  sort_order: number | null;
};

export type ToolPlanRow = {
  id: string;
  tool_id: string;
  plan_name: string;
  plan_slug: string;
  description: string | null;
  price: number | null;
  currency: string | null;
  billing_period: string | null;
  is_free: boolean | null;
  is_trial: boolean | null;
  is_enterprise: boolean | null;
  is_custom_pricing: boolean | null;
  trial_days: number | null;
  free_limit_value: number | null;
  free_limit_unit: string | null;
  free_limit_period: string | null;
  free_limit_text: string | null;
  source_url: string | null;
  last_verified_at: string | null;
  active: boolean | null;
};

export type ToolSourceRow = {
  id: string;
  tool_id: string;
  source_type: string;
  url: string;
  authoritative: boolean | null;
  active: boolean | null;
  content_hash: string | null;
  region_hash: string | null;
  last_checked_at: string | null;
  last_changed_at: string | null;
  status: string | null;
  parse_status: string | null;
  error_message: string | null;
  http_status: number | null;
};

export type ToolSnapshotRow = {
  id: string;
  tool_id: string;
  plan_id: string | null;
  plan_slug: string;
  captured_at: string;
  price: number | null;
  currency: string | null;
  billing_period: string | null;
  free_limit_value: number | null;
  content_hash: string | null;
  source_url: string | null;
};

export type ToolEventRow = {
  id: string;
  tool_id: string;
  event_type: string;
  title: string | null;
  summary: string | null;
  previous_value: string | null;
  new_value: string | null;
  percentage_change: number | null;
  source_url: string | null;
  detected_at: string;
  verified: boolean | null;
};

export type ToolRelationRow = {
  relation_type: string;
  item: RadarCatalogItem;
};

export type RadarMetric = {
  metric_date: string;
  stars: number | null;
  forks: number | null;
  installs: number | null;
  price_input_per_million: number | null;
  price_output_per_million: number | null;
};

export type RadarDaily = {
  radar_date: string;
  title: string | null;
  daily_summary: string | null;
  repos: unknown;
  skills: unknown;
  mcps: unknown;
  llms: unknown;
  price_changes: unknown;
  try_this_week: unknown;
  videos?: unknown;
  tools?: unknown;
};

export type DailyToolKind =
  | "NEW_TOOL"
  | "MAJOR_UPDATE"
  | "PRICE_DROP"
  | "PRICE_INCREASE"
  | "FREE_PLAN_CHANGE"
  | "BREAKOUT_TOOL";

export type RadarItemBase = {
  id?: string;
  slug?: string | null;
  name: string;
  type?: RadarType;
  url?: string | null;
  description?: string | null;
  summary?: string | null;
  why_it_matters?: string | null;
  selection_reason?: string | null;
  // English editorial variants (backfilled by the translate step for the daily edition).
  description_en?: string | null;
  summary_en?: string | null;
  why_it_matters_en?: string | null;
  selection_reason_en?: string | null;
  trend_score?: number | null;
  developer_value?: number | null;
  hype_risk?: number | null;
  radar_score?: number | null;
  recommendation?: RadarRecommendationType | string | null;
  radar_priority?: RadarRecommendationType | string | null;
  radar_label?: string | null;
};

export type RadarRepository = RadarItemBase & {
  stars?: number | null;
  stars_gained_24h?: number | null;
  stars_gained_7d?: number | null;
  growth_percentage?: number | null;
  trend_status?: TrendStatus | null;
};

export type RadarSkill = RadarItemBase & {
  source?: string | null;
  author?: string | null;
  installs?: number | null;
  installs_gained?: number | null;
  growth_percentage?: number | null;
};

export type RadarMcp = RadarItemBase & {
  is_remote?: boolean | null;
  package_registry?: string | null;
  is_open_source?: boolean | null;
  requires_credentials?: boolean | null;
  install_difficulty?: InstallDifficulty | null;
};

export type RadarModel = RadarItemBase & {
  provider?: string | null;
  price_input?: number | null;
  price_output?: number | null;
  context_window?: number | null;
  weekly_rank?: number | null;
  is_free?: boolean | null;
  supports_tools?: boolean | null;
  supports_reasoning?: boolean | null;
  supports_structured_outputs?: boolean | null;
};

export type RadarVideoPick = RadarItemBase & {
  video_id?: string | null;
  channel_name?: string | null;
  thumbnail_url?: string | null;
  published_at?: string | null;
  views?: number | null;
  likes?: number | null;
  comments?: number | null;
  views_per_hour?: number | null;
  views_gained?: number | null;
  growth_percentage?: number | null;
  channel_baseline_multiplier?: number | null;
  youtube_impact_score?: number | null;
  developer_relevance_score?: number | null;
  breakout?: boolean;
  best_explanation?: boolean;
  duration_seconds?: number | null;
};

export type RadarDailyTool = RadarItemBase & {
  type?: "tool";
  kind: DailyToolKind;
  category?: string | null;
  pricing_summary?: string | null;
  cheapest_paid_price?: number | null;
  cheapest_paid_currency?: string | null;
  free_limit_text?: string | null;
  latest_change?: string | null;
  previous_price?: number | null;
  new_price?: number | null;
  percentage_change?: number | null;
  developer_impact?: string | null;
  event_id?: string | null;
  verification_status?: string | null;
};

export type PriceChange = {
  id?: string;
  slug?: string | null;
  model: string;
  provider?: string | null;
  previous_price?: number | null;
  current_price?: number | null;
  change_percentage?: number | null;
  previous_input?: number | null;
  current_input?: number | null;
  input_change_percentage?: number | null;
  previous_output?: number | null;
  current_output?: number | null;
  output_change_percentage?: number | null;
  why_it_matters?: string | null;
  why_it_matters_en?: string | null;
};

export type RadarRecommendation = {
  id?: string;
  slug?: string | null;
  name: string;
  type?: RadarType | string | null;
  reason?: string | null;
  reason_en?: string | null;
  summary?: string | null;
  summary_en?: string | null;
  recommendation?: RadarRecommendationType | string | null;
  radar_score?: number | null;
  radar_priority?: RadarRecommendationType | string | null;
  trend_score?: number | null;
  developer_value?: number | null;
  hype_risk?: number | null;
  trend_status?: TrendStatus | null;
  growth_percentage?: number | null;
  stars?: number | null;
  stars_gained_7d?: number | null;
  url?: string | null;
  youtube_impact_score?: number | null;
  developer_relevance_score?: number | null;
  best_explanation?: boolean;
  duration_seconds?: number | null;
  breakout?: boolean;
  why_picked?: string | null;
  audience?: string | null;
  recommended_action?: string | null;
  recommended_action_en?: string | null;
};

export type RadarNeighbor = {
  radar_date: string;
  title: string | null;
};

export type DailyRadarEdition = {
  radar_date: string;
  title: string | null;
  daily_summary: string | null;
  status?: string | null;
  created_at?: string | null;
  repos: RadarRepository[];
  skills: RadarSkill[];
  mcps: RadarMcp[];
  llms: RadarModel[];
  videos: RadarVideoPick[];
  tools: RadarDailyTool[];
  price_changes: PriceChange[];
  try_this_week: RadarRecommendation[];
  counts: {
    repos: number;
    skills: number;
    mcps: number;
    llms: number;
    videos: number;
    tools: number;
  };
};

export type EditorPick = RadarRecommendation & {
  href: string | null;
  why_picked?: string | null;
  audience?: string | null;
  recommended_action?: string | null;
};

export type HomeSignalType =
  | "adoption_spike"
  | "price_drop"
  | "new_release"
  | "accelerating"
  | "breakout";

export type HomeChangeKind = "price_drop" | "growth_spike" | "breakout" | "product_release";

export type SignalCard = {
  id: string;
  entityType: string;
  name: string;
  href: string | null;
  signalType: HomeSignalType;
  takeaway: string | null;
  metric: string | null;
  dataConfidence: DataConfidence;
  scoreReadiness: ScoreReadiness;
  trustLine: string | null;
};

export type ChangeSpotlight = {
  id: string;
  entityType: string;
  name: string;
  href: string | null;
  changeKind: HomeChangeKind;
  headline: string;
  takeaway: string;
  metric: string | null;
  dataConfidence: DataConfidence;
  scoreReadiness: ScoreReadiness;
  trustLine: string | null;
};

export type CostOpportunity = {
  kind: "model" | "tool";
  id: string;
  name: string;
  href: string | null;
  previous: number;
  current: number;
  percentage: number;
  dimension: string;
  verifiedAt: string | null;
  dataConfidence: DataConfidence;
  scoreReadiness: ScoreReadiness;
};

export type EditorPickCard = EditorPick & {
  whyPicked: string | null;
  audience: string | null;
  recommendedAction: string | null;
  keyMetric: string | null;
  dataConfidence: DataConfidence;
  scoreReadiness: ScoreReadiness;
  trustLine: string | null;
};

export type CompactRow = {
  id: string;
  entityType: string;
  name: string;
  href: string | null;
  metric: string;
  radarScore: number | null;
  dataConfidence: DataConfidence;
  scoreReadiness: ScoreReadiness;
};

export type HomePositioning = {
  kicker: string;
  h1: string;
  lead: string;
};

export type BiggestPriceDrop = {
  kind: "model" | "tool";
  id: string;
  name: string;
  slug: string | null;
  href: string | null;
  previous: number;
  current: number;
  percentage: number;
  dimension: string;
  effectiveDate: string;
};

export type HomeExecutive = {
  radarDate: string | null;
  dailyHref: string;
  intelligenceDay: string;
  positioning: HomePositioning;
  editorPick: EditorPick | null;
  editorPickCard: EditorPickCard | null;
  biggestChange: ChangeSpotlight | null;
  bigStory: NewsStoryCard | null;
  video: RadarVideo | null;
  videoOfDay: RadarVideo | null;
  topSignals: SignalCard[];
  costOpportunity: CostOpportunity | null;
  priceDrop: BiggestPriceDrop | null;
  breakout: RadarCatalogItem | null;
  topNews: NewsStoryCard | null;
  news: NewsStoryCard[];
  topRadar: RadarCatalogItem[];
  topTools: RadarCatalogItem[];
  topRepos: RadarCatalogItem[];
  topSkills: RadarCatalogItem[];
  topModels: RadarCatalogItem[];
  compact: {
    tools: CompactRow[];
    repos: CompactRow[];
    skills: CompactRow[];
    models: CompactRow[];
  };
  dailyRadarCta: { date: string; href: string };
};

export type NewsCategoryRow = {
  slug: string;
  labelEn: string;
  labelEs: string;
  sortOrder: number;
  active: boolean;
};

export type NewsStoryCard = {
  id: string;
  slug: string;
  originalTitle: string | null;
  displayTitle: string | null;
  primaryUrl: string | null;
  categorySlug: string | null;
  categoryLabelEn: string | null;
  categoryLabelEs: string | null;
  publishedAt: string;
  summaryEs: string | null;
  summaryEn: string | null;
  whyItMattersEs: string | null;
  whyItMattersEn: string | null;
  newsImpact: number;
  radarStatus: string;
  isBreakout: boolean;
  seoIndexable: boolean;
  primarySourceName: string | null;
  mentionCount: number;
  hnPoints: number | null;
  hnComments: number | null;
};

export type NewsMentionRow = {
  id: string;
  title: string | null;
  url: string;
  sourceRole: string;
  isPrimary: boolean;
  publishedAt: string | null;
  sourceName: string;
  authorityTier: string;
};

export type NewsRelatedEntity = {
  itemId: string;
  name: string;
  slug: string | null;
  type: string;
  confidence: number;
  evidence: string | null;
};

export type NewsStoryDetail = NewsStoryCard & {
  keyFacts: unknown;
  affectedAreas: string[] | null;
  developerRelevance: number | null;
  technicalImpact: number | null;
  novelty: number | null;
  sourceAuthority: number | null;
  communityBonus: number | null;
  mentions: NewsMentionRow[];
  related: NewsRelatedEntity[];
};

export type ItemExtras = {
  id: string;
  slug: string | null;
  type: RadarType | string | null;
  name: string | null;
  source: string | null;
  url: string | null;
  description: string | null;
  external_id: string | null;
  package_registry: string | null;
  is_open_source: boolean | null;
  requires_credentials: boolean | null;
  installation_difficulty: number | null;
  is_remote: boolean | null;
};

export type DesignResourcePricing = "gratis" | "freemium" | "de_pago";

export type DesignResource = {
  id: string;
  slug: string;
  name: string;
  url: string;
  tagline_es: string | null;
  tagline_en: string | null;
  description_es: string | null;
  description_en: string | null;
  seo_description_es: string | null;
  seo_description_en: string | null;
  pricing: DesignResourcePricing;
  tags: string[];
  source_label: string | null;
  source_url: string | null;
  logo_url: string | null;
  votes: number;
  sort_order: number;
  active: boolean;
  created_at: string;
  updated_at: string;
};
