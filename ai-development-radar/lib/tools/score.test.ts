import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { TOOL_SCORE_WEIGHTS } from "@/lib/tools/constants";
import { toolRadarScore, toolScoreWeightsTotal } from "@/lib/tools/score";

describe("tool radar score", () => {
  it("keeps component weights totaling 100", () => {
    assert.equal(toolScoreWeightsTotal(), 100);
    assert.equal(TOOL_SCORE_WEIGHTS.usefulness, 30);
    assert.equal(TOOL_SCORE_WEIGHTS.adoption, 20);
    assert.equal(TOOL_SCORE_WEIGHTS.updates, 15);
    assert.equal(TOOL_SCORE_WEIGHTS.priceValue, 15);
    assert.equal(TOOL_SCORE_WEIGHTS.maturity, 10);
    assert.equal(TOOL_SCORE_WEIGHTS.community, 5);
    assert.equal(TOOL_SCORE_WEIGHTS.documentation, 5);
  });

  it("weights a sample vector without LLM involvement", () => {
    assert.equal(
      toolRadarScore({
        usefulness: 100,
        adoption: 0,
        updates: 0,
        priceValue: 0,
        maturity: 0,
        community: 0,
        documentation: 0,
      }),
      30,
    );
    assert.equal(
      toolRadarScore({
        usefulness: 100,
        adoption: 100,
        updates: 100,
        priceValue: 100,
        maturity: 100,
        community: 100,
        documentation: 100,
      }),
      100,
    );
    assert.equal(
      toolRadarScore({
        usefulness: 80,
        adoption: 50,
        updates: 40,
        priceValue: 20,
        maturity: 10,
        community: 0,
        documentation: 100,
      }),
      49,
    );
  });
});
