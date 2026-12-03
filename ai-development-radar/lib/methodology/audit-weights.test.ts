import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { NEWS_SCORE_WEIGHTS, NEWS_COMMUNITY_BONUS_CAP } from "@/lib/news/constants";
import { TOOL_SCORE_WEIGHTS } from "@/lib/tools/constants";
import {
  CATALOG_FAMILY_WEIGHTS,
  METHODOLOGY_WEIGHTS,
  methodologyWeightsSnapshot,
  sumWeightRecord,
} from "@/lib/methodology/weights";
import { YOUTUBE_IMPACT_WEIGHTS, YOUTUBE_RADAR_WEIGHTS } from "@/lib/youtube/constants";

describe("methodology weight audit", () => {
  it("tool score weights sum to 100", () => {
    assert.equal(sumWeightRecord(TOOL_SCORE_WEIGHTS), 100);
    assert.equal(sumWeightRecord(METHODOLOGY_WEIGHTS.toolScore), 100);
  });

  it("catalog family weights sum to 100 per family", () => {
    assert.equal(sumWeightRecord(CATALOG_FAMILY_WEIGHTS.repoMcpLlmSkill), 100);
    const videoPct = Object.values(CATALOG_FAMILY_WEIGHTS.video).reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(videoPct - 1) < 0.001 || videoPct === 100);
  });

  it("news impact weights sum to 100", () => {
    assert.equal(sumWeightRecord(NEWS_SCORE_WEIGHTS), 100);
    assert.equal(METHODOLOGY_WEIGHTS.newsCommunityBonusCap, NEWS_COMMUNITY_BONUS_CAP);
  });

  it("youtube weights match production constants", () => {
    assert.deepEqual(METHODOLOGY_WEIGHTS.youtubeImpact, YOUTUBE_IMPACT_WEIGHTS);
    assert.deepEqual(METHODOLOGY_WEIGHTS.youtubeRadar, YOUTUBE_RADAR_WEIGHTS);
    const impactSum = Object.values(YOUTUBE_IMPACT_WEIGHTS).reduce((a, b) => a + b, 0);
    const radarSum = Object.values(YOUTUBE_RADAR_WEIGHTS).reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(impactSum - 1) < 0.001);
    assert.ok(Math.abs(radarSum - 1) < 0.001);
  });

  it("methodology snapshot mirrors live constants", () => {
    assert.deepEqual(methodologyWeightsSnapshot(), METHODOLOGY_WEIGHTS);
  });
});
