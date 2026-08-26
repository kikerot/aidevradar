import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { NEWS_SCORE_WEIGHTS } from "@/lib/news/constants";
import {
  communityBonus,
  newsImpactScore,
  newsScoreWeightsTotal,
} from "@/lib/news/score";

describe("news impact score", () => {
  it("keeps weights totaling 100", () => {
    assert.equal(newsScoreWeightsTotal(), 100);
    assert.equal(NEWS_SCORE_WEIGHTS.developerRelevance, 35);
    assert.equal(NEWS_SCORE_WEIGHTS.sourceAuthority, 25);
    assert.equal(NEWS_SCORE_WEIGHTS.technicalImpact, 25);
    assert.equal(NEWS_SCORE_WEIGHTS.novelty, 15);
  });

  it("computes base without LLM final score", () => {
    assert.equal(
      newsImpactScore({
        developerRelevance: 100,
        sourceAuthority: 0,
        technicalImpact: 0,
        novelty: 0,
      }),
      35,
    );
    assert.equal(
      newsImpactScore(
        {
          developerRelevance: 100,
          sourceAuthority: 100,
          technicalImpact: 100,
          novelty: 100,
        },
        10,
      ),
      100,
    );
  });

  it("age-normalizes community bonus so velocity beats stale points", () => {
    const fresh = communityBonus({ hnPoints: 150, hnComments: 40, ageHours: 2 });
    const stale = communityBonus({ hnPoints: 250, hnComments: 80, ageHours: 72 });
    assert.ok(fresh > stale);
    assert.ok(fresh <= 10);
    assert.ok(stale >= 0);
  });
});
