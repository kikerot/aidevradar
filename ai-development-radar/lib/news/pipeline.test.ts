import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { findClusterMatch } from "@/lib/news/fingerprint";
import { normalizeArticleUrl } from "@/lib/news/url";
import { newsImpactScore } from "@/lib/news/score";
import { isTopStoryEligible } from "@/lib/news/rank";

describe("news pipeline style", () => {
  it("normalize → cluster → score → top story eligibility", () => {
    const url = normalizeArticleUrl(
      "https://www.apple.com/newsroom/macbook/?utm_campaign=x",
    );
    assert.ok(url);
    const existing = [
      {
        id: "s1",
        normalizedUrls: [url],
        primaryUrl: url,
        fingerprint: null,
        publishedAt: "2026-08-26T08:00:00Z",
      },
    ];
    const match = findClusterMatch(
      { normalizedUrl: `${url}?fbclid=1`, publishedAt: "2026-08-26T09:00:00Z" },
      existing,
    );
    assert.equal(match?.id, "s1");
    const impact = newsImpactScore({
      developerRelevance: 90,
      sourceAuthority: 95,
      technicalImpact: 85,
      novelty: 80,
    });
    assert.ok(impact >= 60);
    assert.equal(
      isTopStoryEligible({
        id: "s1",
        newsImpact: impact,
        publishedAt: "2026-08-26T08:00:00Z",
        isBreakout: false,
        summaryEs: "es",
        summaryEn: "en",
        whyItMattersEs: "es",
        whyItMattersEn: "en",
        primaryUrl: url,
      }, new Date("2026-08-26T12:00:00Z")),
      true,
    );
  });
});
