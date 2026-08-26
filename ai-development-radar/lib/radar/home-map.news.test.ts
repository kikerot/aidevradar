import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { pickTopNews } from "@/lib/radar/news-map";
import type { NewsStoryCard } from "@/lib/radar/types";

function card(partial: Partial<NewsStoryCard> & { id: string }): NewsStoryCard {
  return {
    slug: partial.slug ?? partial.id,
    originalTitle: "t",
    displayTitle: "t",
    primaryUrl: "https://example.com/a",
    categorySlug: "ai-hardware",
    categoryLabelEn: "AI Hardware",
    categoryLabelEs: "Hardware IA",
    publishedAt: partial.publishedAt ?? "2026-08-26T10:00:00Z",
    summaryEs: "es",
    summaryEn: "en",
    whyItMattersEs: "es",
    whyItMattersEn: "en",
    newsImpact: partial.newsImpact ?? 80,
    radarStatus: "important",
    isBreakout: partial.isBreakout ?? false,
    seoIndexable: true,
    primarySourceName: "Example",
    mentionCount: 1,
    hnPoints: null,
    hnComments: null,
    ...partial,
  };
}

describe("pickTopNews home", () => {
  it("picks the recent high-impact story and omits when none eligible", () => {
    const now = new Date("2026-08-26T12:00:00Z");
    const picked = pickTopNews(
      [
        card({ id: "old", newsImpact: 95, publishedAt: "2026-08-20T12:00:00Z" }),
        card({ id: "fresh", newsImpact: 70, publishedAt: "2026-08-26T01:00:00Z" }),
      ],
      now,
    );
    assert.equal(picked?.id, "fresh");
    assert.equal(pickTopNews([], now), null);
  });

  it("prefers breakout when eligible", () => {
    const now = new Date("2026-08-26T12:00:00Z");
    const picked = pickTopNews(
      [
        card({ id: "a", newsImpact: 92, publishedAt: "2026-08-26T01:00:00Z" }),
        card({
          id: "b",
          newsImpact: 96,
          isBreakout: true,
          publishedAt: "2026-08-26T02:00:00Z",
        }),
      ],
      now,
    );
    assert.equal(picked?.id, "b");
  });
});
