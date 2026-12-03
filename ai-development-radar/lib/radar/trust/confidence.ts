import type { DataConfidence, TrustInput } from "@/lib/radar/trust/types";
import { resolveScoreReadiness } from "@/lib/radar/trust/readiness";

function isVerifiedTool(status: string | null | undefined): boolean {
  return status === "VERIFIED" || status === "RECENTLY_VERIFIED";
}

/** Mirrors SQL `radar_data_confidence`. */
export function dataConfidence(input: TrustInput): DataConfidence {
  const readiness = resolveScoreReadiness(input);

  if (readiness === "unavailable") return "incomplete";
  if (input.analysis_status === "pending") return "low";

  if (input.type === "tool") {
    if (readiness === "ready" && isVerifiedTool(input.verification_status)) return "high";
    if (readiness === "ready") return "medium";
    if (readiness === "preliminary") return "low";
    return "incomplete";
  }

  if (input.type === "video") {
    if (readiness === "ready") return "high";
    if (readiness === "preliminary") return "medium";
    return "incomplete";
  }

  if (readiness === "ready") return "high";
  if (readiness === "preliminary") return "medium";
  return "incomplete";
}

export function normalizeDataConfidence(value: string | null | undefined): DataConfidence | null {
  if (value === "high" || value === "medium" || value === "low" || value === "incomplete") {
    return value;
  }
  return null;
}

export function resolveDataConfidence(input: TrustInput): DataConfidence {
  return normalizeDataConfidence(input.data_confidence) ?? dataConfidence(input);
}

export function confidenceRank(level: DataConfidence): number {
  switch (level) {
    case "high":
      return 4;
    case "medium":
      return 3;
    case "low":
      return 2;
    default:
      return 1;
  }
}
