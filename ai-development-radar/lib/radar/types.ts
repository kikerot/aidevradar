import type { RadarType } from "@/lib/site";

export type { RadarType };

export type RadarRecommendationType =
  | "breakout"
  | "must_try"
  | "try"
  | "watch"
  | "low_priority"
  | "ignore";

export type RadarLevel = RadarRecommendationType;

export type TrendStatus = "exploding" | "trending" | "rising" | "stable";

export type InstallDifficulty = "easy" | "medium" | "advanced";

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
  why_it_matters: string | null;
  main_use_cases: string[] | null;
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
  category: string | null;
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
};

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
};

export type RadarRecommendation = {
  id?: string;
  slug?: string | null;
  name: string;
  type?: RadarType | string | null;
  reason?: string | null;
  summary?: string | null;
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
  price_changes: PriceChange[];
  try_this_week: RadarRecommendation[];
  counts: {
    repos: number;
    skills: number;
    mcps: number;
    llms: number;
    videos: number;
  };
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
