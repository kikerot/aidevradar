export type VideoFormat = "video" | "short";

export type VideoRecommendation = "must_watch" | "watch" | "optional" | "ignore";

export type VideoContentType =
  | "tutorial"
  | "explainer"
  | "demo"
  | "news"
  | "review"
  | "opinion"
  | "other";

export type YouTubeVideoMetrics = {
  views: number | null;
  likes: number | null;
  comments: number | null;
  publishedAt: string | Date | null;
  capturedAt?: string | Date | null;
  previousViews?: number | null;
  previousCapturedAt?: string | Date | null;
  previous2Views?: number | null;
  previous2CapturedAt?: string | Date | null;
  channelBaselineViews?: number | null;
  developerRelevanceScore?: number | null;
};

export type YouTubeImpactComponents = {
  viewsPerHour: number;
  growth: number;
  engagement: number;
  channel: number;
  recency: number;
  relevance: number;
};

export type YouTubeImpactScore = {
  viewsPerHour: number | null;
  hoursSincePublish: number | null;
  viewsGained: number | null;
  growthVelocity: number | null;
  acceleration: number | null;
  engagementRate: number | null;
  channelRelativePerformance: number | null;
  components: YouTubeImpactComponents;
  impactScore: number;
  radarScore: number;
  isBreakout: boolean;
  breakoutReasons: string[];
  isBestExplanation: boolean;
};

export type RadarVideo = {
  id?: string;
  video_id: string;
  slug?: string | null;
  title: string;
  channel_name: string;
  channel_id?: string | null;
  thumbnail_url?: string | null;
  published_at: string;
  duration_seconds?: number | null;
  views?: number | null;
  likes?: number | null;
  comments?: number | null;
  views_per_hour?: number | null;
  views_gained?: number | null;
  growth_velocity?: number | null;
  growth_percentage?: number | null;
  acceleration?: number | null;
  engagement_rate?: number | null;
  channel_subscribers?: number | null;
  channel_baseline_views?: number | null;
  channel_baseline_multiplier?: number | null;
  youtube_impact_score?: number | null;
  developer_relevance_score?: number | null;
  radar_score?: number | null;
  radar_priority?: string | null;
  recommendation?: VideoRecommendation | string | null;
  breakout?: boolean;
  best_explanation?: boolean;
  summary?: string | null;
  why_it_matters?: string | null;
  content_type?: VideoContentType | string | null;
  video_format?: VideoFormat;
  /** Spoken/content language (ISO 639-1); not site UI locale. */
  language?: string | null;
  url: string;
};

export type YoutubeDeveloperAnalysis = {
  developer_relevance_score: number;
  summary: string;
  why_it_matters: string;
  main_topics: string[];
  content_type: VideoContentType | string;
  recommendation: VideoRecommendation;
};
