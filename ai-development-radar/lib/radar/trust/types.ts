import type { RadarType } from "@/lib/site";

export type ScoreReadiness = "ready" | "preliminary" | "unavailable";
export type DataConfidence = "high" | "medium" | "low" | "incomplete";
export type AnalysisStatus = "complete" | "pending" | "failed";
export type PublicationSurface = "homepage" | "editorial" | "directory" | "detail";

export type TrustInput = {
  type: RadarType | string;
  trend_score?: number | null;
  developer_value_score?: number | null;
  hype_risk?: number | null;
  youtube_impact_score?: number | null;
  developer_relevance_score?: number | null;
  adoption_score?: number | null;
  updates_score?: number | null;
  price_value_score?: number | null;
  maturity_score?: number | null;
  community_score?: number | null;
  documentation_score?: number | null;
  radar_score?: number | null;
  verification_status?: string | null;
  analysis_status?: AnalysisStatus | string | null;
  ai_summary?: string | null;
  description?: string | null;
  why_it_matters?: string | null;
  score_readiness?: ScoreReadiness | string | null;
  data_confidence?: DataConfidence | string | null;
  authoritative_radar_score?: number | null;
};

export type TrustSnapshot = {
  scoreReadiness: ScoreReadiness;
  dataConfidence: DataConfidence;
  authoritativeScore: number | null;
  legacyScore: number | null;
  analysisStatus: AnalysisStatus;
};

export type PublicationDecision = "eligible" | "category_only" | "blocked";
