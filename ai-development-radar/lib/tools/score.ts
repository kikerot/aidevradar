import {
  TOOL_SCORE_WEIGHTS,
  TOOL_SCORE_WEIGHT_TOTAL,
} from "@/lib/tools/constants";

export type ToolScoreComponents = {
  usefulness: number;
  adoption: number;
  updates: number;
  priceValue: number;
  maturity: number;
  community: number;
  documentation: number;
};

export function toolScoreWeightsTotal(): number {
  return (
    TOOL_SCORE_WEIGHTS.usefulness +
    TOOL_SCORE_WEIGHTS.adoption +
    TOOL_SCORE_WEIGHTS.updates +
    TOOL_SCORE_WEIGHTS.priceValue +
    TOOL_SCORE_WEIGHTS.maturity +
    TOOL_SCORE_WEIGHTS.community +
    TOOL_SCORE_WEIGHTS.documentation
  );
}

function clampComponent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

/** Composite Tool Radar Score 0–100. LLM must not compute this. */
export function toolRadarScore(parts: ToolScoreComponents): number {
  const w = TOOL_SCORE_WEIGHTS;
  const raw =
    (clampComponent(parts.usefulness) * w.usefulness +
      clampComponent(parts.adoption) * w.adoption +
      clampComponent(parts.updates) * w.updates +
      clampComponent(parts.priceValue) * w.priceValue +
      clampComponent(parts.maturity) * w.maturity +
      clampComponent(parts.community) * w.community +
      clampComponent(parts.documentation) * w.documentation) /
    TOOL_SCORE_WEIGHT_TOTAL;
  return Math.round(raw * 100) / 100;
}
