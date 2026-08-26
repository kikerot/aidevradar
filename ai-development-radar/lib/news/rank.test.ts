import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isTopStoryEligible,
  pickTopNewsCandidate,
  recencyFactor,
} from "@/lib/news/rank";

describe("news recency rank", () => {
  it("halves roughly every 24h", () => {
    assert.ok(Math.abs(recencyFactor(24) - 0.5) < 1e-9);
    assert.ok(Math.abs(recencyFactor(0) - 1) < 1e-9);
  });

  it("drops 5-day stories from home Top Story", () => {
    const now = new Date("2026-08-26T12:00:00Z");
    const old = {
      id: "old",
      newsImpact: 92,
      publishedAt: "2026-08-21T12:00:00Z",
      isBreakout: false,
      summaryEs: "a",
      summaryEn: "a",
      whyItMattersEs: "b",
      whyItMattersEn: "b",
      primaryUrl: "https://example.com/a",
    };
    assert.equal(isTopStoryEligible(old, now), false);
    const fresh = {
      ...old,
      id: "fresh",
      publishedAt: "2026-08-26T01:00:00Z",
      newsImpact: 70,
    };
    assert.equal(isTopStoryEligible(fresh, now), true);
    assert.equal(pickTopNewsCandidate([old, fresh], now)?.id, "fresh");
  });
});
