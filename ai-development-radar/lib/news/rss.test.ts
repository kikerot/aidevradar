import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseFeedXml } from "@/lib/news/rss";
import {
  fallbackAnalysis,
  prepareFeedEntries,
  radarSlugify,
} from "@/lib/news/collector-pipeline";

const RSS = `<?xml version="1.0"?>
<rss version="2.0"><channel>
<item>
  <title>New developer API for agents</title>
  <link>https://blog.cloudflare.com/agents-api/?utm_source=rss</link>
  <pubDate>Wed, 26 Aug 2026 08:00:00 GMT</pubDate>
  <description>Cloudflare ships an SDK for AI agents on Workers.</description>
  <guid>https://blog.cloudflare.com/agents-api/</guid>
</item>
<item>
  <title>Celebrity AI selfie app</title>
  <link>https://blog.cloudflare.com/celeb/</link>
  <pubDate>Wed, 26 Aug 2026 07:00:00 GMT</pubDate>
  <description>stock price soars</description>
</item>
</channel></rss>`;

describe("parseFeedXml", () => {
  it("parses RSS items", () => {
    const items = parseFeedXml(RSS);
    assert.equal(items.length, 2);
    assert.equal(items[0]?.title, "New developer API for agents");
    assert.match(items[0]?.url || "", /agents-api/);
  });
});

describe("prepareFeedEntries", () => {
  it("keeps developer items on allowlisted domain and drops consumer PR", () => {
    const entries = parseFeedXml(RSS);
    const prepared = prepareFeedEntries(
      entries,
      {
        id: "1",
        slug: "cloudflare",
        domain: "cloudflare.com",
        authorityTier: "official",
        authorityScore: 95,
        feedUrl: "https://blog.cloudflare.com/rss/",
        sourceUrl: null,
        fetchMethod: "RSS",
        etag: null,
        lastModified: null,
        categoryHint: "ai-infrastructure",
      },
      [],
      new Date("2026-08-26T12:00:00Z"),
    );
    assert.equal(prepared.length, 2);
    assert.equal(prepared[0]?.passPrefilter, true);
    assert.equal(prepared[1]?.passPrefilter, false);
    assert.ok(prepared[0]?.normalizedUrl?.includes("agents-api"));
    assert.ok(!prepared[0]?.normalizedUrl?.includes("utm_"));
  });
});

describe("fallbackAnalysis + slugify", () => {
  it("boosts developer API titles", () => {
    const a = fallbackAnalysis("New developer API for agents", "SDK release", "cloud-ai");
    assert.ok(a.developerRelevance >= 70);
    assert.equal(radarSlugify("New developer API for agents"), "new-developer-api-for-agents");
  });
});
