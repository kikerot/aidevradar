import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseDailyRadarVideos } from "@/lib/radar/video-map";
import { parseVideos } from "@/lib/radar/utils";
import type { RadarCatalogItem } from "@/lib/radar/types";

function catalog(overrides: Partial<RadarCatalogItem> & Pick<RadarCatalogItem, "id" | "name" | "language">): RadarCatalogItem {
  return {
    type: "video",
    source: "youtube",
    url: null,
    slug: null,
    seo_title: null,
    seo_description: null,
    seo_indexable: false,
    content_updated_at: null,
    description: null,
    ai_summary: null,
    why_it_matters: null,
    main_use_cases: null,
    stars: null,
    forks: null,
    installs: null,
    provider: null,
    context_length: null,
    price_input: null,
    price_output: null,
    is_free: null,
    supports_tools: null,
    supports_reasoning: null,
    supports_structured_outputs: null,
    recommendation: null,
    category: null,
    first_seen: null,
    external_id: overrides.video_id ?? "vid-1",
    canonical_slug: null,
    install_url: null,
    version: null,
    is_remote: null,
    trend_score: null,
    developer_value_score: null,
    hype_risk: null,
    radar_score: null,
    radar_priority: null,
    stars_gained: null,
    stars_growth_percentage: null,
    installs_gained: null,
    installs_growth_percentage: null,
    weekly_rank: null,
    price_input_per_million: null,
    price_output_per_million: null,
    video_id: "vid-1",
    ...overrides,
  };
}

describe("parseDailyRadarVideos language gate", () => {
  it("keeps only en/es and drops null or other languages", () => {
    const rows = parseDailyRadarVideos([
      { video_id: "en1", title: "English", language: "en" },
      { video_id: "ja1", title: "日本語", language: "ja" },
      { video_id: "none", title: "Unknown" },
      { video_id: "es1", title: "Español", language: "es" },
    ]);
    assert.deepEqual(
      rows.map((r) => r.video_id),
      ["en1", "es1"],
    );
  });
});

describe("parseVideos language gate", () => {
  it("uses catalog language when jsonb omits it", () => {
    const id = "11111111-1111-4111-8111-111111111111";
    const rows = parseVideos(
      [{ id, title: "From catalog", video_id: "abc" }],
      [catalog({ id, name: "From catalog", language: "en", video_id: "abc" })],
      [],
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].video_id, "abc");
  });

  it("hides videos whose catalog language is not en/es", () => {
    const id = "22222222-2222-4222-8222-222222222222";
    const rows = parseVideos(
      [{ id, title: "Japanese", video_id: "xyz", language: "ja" }],
      [catalog({ id, name: "Japanese", language: "ja", video_id: "xyz" })],
      [],
    );
    assert.deepEqual(rows, []);
  });
});
