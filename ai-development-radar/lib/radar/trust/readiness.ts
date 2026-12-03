import type { ScoreReadiness, TrustInput } from "@/lib/radar/trust/types";

function isPresent(value: number | null | undefined): boolean {
  return value != null && Number.isFinite(Number(value));
}

function catalogTrendReady(input: TrustInput): boolean {
  return isPresent(input.trend_score);
}

function catalogValueReady(input: TrustInput): boolean {
  return isPresent(input.developer_value_score);
}

function catalogHypeReady(input: TrustInput): boolean {
  return isPresent(input.hype_risk);
}

function toolCoreReady(input: TrustInput): boolean {
  return (
    isPresent(input.developer_value_score) &&
    isPresent(input.adoption_score) &&
    isPresent(input.updates_score) &&
    isPresent(input.price_value_score)
  );
}

function videoCoreReady(input: TrustInput): boolean {
  return isPresent(input.youtube_impact_score) && isPresent(input.developer_relevance_score);
}

/** Mirrors SQL `radar_score_readiness` — keep in sync with migration. */
export function scoreReadiness(input: TrustInput): ScoreReadiness {
  const type = String(input.type);

  if (input.analysis_status === "failed") {
    return "unavailable";
  }

  switch (type) {
    case "tool": {
      if (toolCoreReady(input)) return "ready";
      if (isPresent(input.developer_value_score) || isPresent(input.adoption_score)) {
        return "preliminary";
      }
      return "unavailable";
    }
    case "video": {
      if (videoCoreReady(input)) return "ready";
      if (isPresent(input.youtube_impact_score) || isPresent(input.developer_relevance_score)) {
        return "preliminary";
      }
      return "unavailable";
    }
    case "repo":
    case "mcp":
    case "llm":
    case "skill": {
      const hasTrend = catalogTrendReady(input);
      const hasValue = catalogValueReady(input);
      const hasHype = catalogHypeReady(input);
      if (hasTrend && hasValue && hasHype) return "ready";
      if (hasTrend || hasValue) return "preliminary";
      return "unavailable";
    }
    default:
      return input.radar_score != null ? "preliminary" : "unavailable";
  }
}

export function normalizeScoreReadiness(value: string | null | undefined): ScoreReadiness | null {
  if (value === "ready" || value === "preliminary" || value === "unavailable") return value;
  return null;
}

export function resolveScoreReadiness(input: TrustInput): ScoreReadiness {
  return normalizeScoreReadiness(input.score_readiness) ?? scoreReadiness(input);
}
