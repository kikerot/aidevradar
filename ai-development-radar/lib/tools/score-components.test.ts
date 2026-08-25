import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { toolRadarScore } from "@/lib/tools/score";
import {
  toolBreakoutFromFacts,
  toolScoreComponentsFromFacts,
} from "@/lib/tools/score-components";

describe("tool score components", () => {
  it("does not take a composite score from the LLM", () => {
    const components = toolScoreComponentsFromFacts({
      usefulness: 50,
      pricingLabels: ["UNKNOWN"],
    });
    const { score, isBreakout } = toolBreakoutFromFacts(components, null);
    assert.equal(score, toolRadarScore(components));
    assert.equal(isBreakout, false);
    assert.ok(score < 95);
  });

  it("raises price/value for honest free-with-limits vs unknown", () => {
    const unknown = toolScoreComponentsFromFacts({ pricingLabels: ["UNKNOWN"] });
    const limited = toolScoreComponentsFromFacts({ pricingLabels: ["FREE_WITH_LIMITS"] });
    assert.ok(limited.priceValue > unknown.priceValue);
  });
});
