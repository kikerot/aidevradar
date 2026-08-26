import {
  decideSourceExtraction,
  extractSourceRegion,
  type HashDecision,
} from "@/lib/tools/hash";
import {
  comparablePlanHashPayload,
  mergePricingExtract,
  type ExtractedPlan,
  type PricingExtract,
} from "@/lib/tools/extract";
import { classifyPlanSetChanges, type PlanFact, type ToolEventDraft } from "@/lib/tools/events";
import {
  toolBreakoutFromFacts,
  toolScoreComponentsFromFacts,
} from "@/lib/tools/score-components";
import type { ToolScoreComponents } from "@/lib/tools/score";
import type { ToolBreakoutSignals } from "@/lib/tools/breakout";
import type { PricingLabel } from "@/lib/tools/constants";

export type SourceCheckInput = {
  httpStatus: number | null;
  body: string | null;
  sourceType: string;
  previousContentHash?: string | null;
  previousRegionHash?: string | null;
  currentPlans: ExtractedPlan[];
};

export type SourceCheckResult = {
  fetchFailed: boolean;
  keepExistingPlans: boolean;
  hash: HashDecision | null;
  sourceStatus: "ok" | "unchanged" | "changed" | "error" | "source_unavailable";
  parseStatus: "ok" | "partial" | "failed" | "skipped_unchanged" | "needs_browser";
  shouldRunLlm: boolean;
  dataText: string;
};

export function inspectFetchedSource(input: SourceCheckInput): SourceCheckResult {
  const failed =
    input.body == null ||
    input.body.trim() === "" ||
    input.httpStatus == null ||
    input.httpStatus >= 400 ||
    input.httpStatus < 200;
  if (failed) {
    return {
      fetchFailed: true,
      keepExistingPlans: true,
      hash: null,
      sourceStatus: "source_unavailable",
      parseStatus: "failed",
      shouldRunLlm: false,
      dataText: "",
    };
  }

  const hash = decideSourceExtraction({
    rawBody: input.body ?? "",
    sourceType: input.sourceType,
    previousContentHash: input.previousContentHash,
    previousRegionHash: input.previousRegionHash,
    hasExistingPlans: input.currentPlans.length > 0,
  });

  if (!hash.shouldRunLlm) {
    return {
      fetchFailed: false,
      keepExistingPlans: true,
      hash,
      sourceStatus: "unchanged",
      parseStatus: "skipped_unchanged",
      shouldRunLlm: false,
      dataText: "",
    };
  }

  return {
    fetchFailed: false,
    keepExistingPlans: false,
    hash,
    sourceStatus: "changed",
    parseStatus: "ok",
    shouldRunLlm: true,
    dataText: extractSourceRegion(input.body ?? "", input.sourceType).text,
  };
}

export function applyPricingExtract(input: {
  inspection: SourceCheckResult;
  currentPlans: ExtractedPlan[];
  llmRaw?: unknown;
  facts?: Parameters<typeof toolScoreComponentsFromFacts>[0];
  breakoutSignals?: ToolBreakoutSignals | null;
}): {
  keepExistingPlans: boolean;
  plans: ExtractedPlan[];
  extract: PricingExtract | null;
  events: ToolEventDraft[];
  snapshotHashes: { plan_slug: string; content_hash: string }[];
  components: ToolScoreComponents | null;
  radarScore: number | null;
  isBreakout: boolean;
} {
  if (input.inspection.keepExistingPlans || input.inspection.fetchFailed) {
    return {
      keepExistingPlans: true,
      plans: input.currentPlans,
      extract: null,
      events: [],
      snapshotHashes: [],
      components: null,
      radarScore: null,
      isBreakout: false,
    };
  }

  const extract = mergePricingExtract(input.inspection.dataText, input.llmRaw);
  if (extract.plans.length === 0 && input.currentPlans.length > 0) {
    return {
      keepExistingPlans: true,
      plans: input.currentPlans,
      extract,
      events: [],
      snapshotHashes: [],
      components: null,
      radarScore: null,
      isBreakout: false,
    };
  }

  const events = classifyPlanSetChanges(
    input.currentPlans as PlanFact[],
    extract.plans as PlanFact[],
  );
  const snapshotHashes = extract.plans.map((plan) => ({
    plan_slug: plan.plan_slug,
    content_hash: comparablePlanHashPayload(plan),
  }));
  const labels = extract.pricing_labels as PricingLabel[];
  const cheapestPaid = extract.plans
    .map((plan) => plan.price)
    .filter((price): price is number => price != null && price > 0)
    .sort((a, b) => a - b)[0] ?? null;
  const components = toolScoreComponentsFromFacts({
    ...input.facts,
    pricingLabels: labels,
    cheapestPaid,
    highImpactEvents30d:
      (input.facts?.highImpactEvents30d ?? 0) +
      events.filter((event) => event.event_type.includes("PRICE") || event.event_type.includes("FREE")).length,
  });
  const { score, isBreakout } = toolBreakoutFromFacts(components, input.breakoutSignals ?? null);
  return {
    keepExistingPlans: false,
    plans: extract.plans,
    extract,
    events,
    snapshotHashes,
    components,
    radarScore: score,
    isBreakout,
  };
}
