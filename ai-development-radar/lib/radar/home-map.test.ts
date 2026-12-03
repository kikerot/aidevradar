import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  capHomeList,
  HOME_CAPS,
  madridDateKey,
  pickBiggestChange,
  pickBreakout,
  pickCostOpportunity,
  pickEditorPick,
  pickModelDropDimension,
  pickTopSignals,
  selectBiggestPriceDrop,
  toBiggestPriceDrop,
  type PriceDropCandidateInput,
} from "@/lib/radar/home-map";
import type { BiggestPriceDrop, RadarCatalogItem, RadarRecommendation } from "@/lib/radar/types";

function rec(partial: Partial<RadarRecommendation> & { name: string }): RadarRecommendation {
  return partial;
}

function drop(partial: Partial<PriceDropCandidateInput> & Pick<PriceDropCandidateInput, "kind" | "id" | "name">): PriceDropCandidateInput {
  return {
    slug: partial.slug ?? partial.name.toLowerCase(),
    previous: 20,
    current: 16,
    percentage: -20,
    dimension: partial.kind === "tool" ? "Pro" : "input",
    effectiveDate: "2026-08-25",
    radarDate: "2026-08-25",
    verified: partial.kind === "tool" ? true : undefined,
    eventType: partial.kind === "tool" ? "PRICE_DECREASE" : undefined,
    ...partial,
  };
}

describe("pickEditorPick", () => {
  it("omits the pick when try_this_week is empty or missing", () => {
    assert.equal(pickEditorPick([]), null);
    assert.equal(pickEditorPick(null), null);
    assert.equal(pickEditorPick(undefined), null);
  });

  it("selects the first editorial item even when a later item has a higher score", () => {
    const picked = pickEditorPick([
      rec({ name: "First editorial", type: "repo", slug: "first-editorial", radar_score: 41 }),
      rec({ name: "Higher score", type: "tool", slug: "higher-score", radar_score: 99 }),
    ]);
    assert.equal(picked?.name, "First editorial");
    assert.equal(picked?.href, "/repositories/first-editorial");
    assert.notEqual(picked?.name, "Higher score");
  });
});

describe("selectBiggestPriceDrop", () => {
  it("prefers the more negative percentage between a model and a tool", () => {
    const winner = selectBiggestPriceDrop([
      drop({ kind: "tool", id: "t1", name: "Tool Plan", slug: "tool-plan", percentage: -10 }),
      drop({
        kind: "model",
        id: "m1",
        name: "Model Tokens",
        slug: "model-tokens",
        percentage: -25,
        dimension: "output",
      }),
    ]);
    assert.equal(winner?.kind, "model");
    assert.equal(winner?.percentage, -25);
    assert.equal(winner?.href, "/models/model-tokens");
  });

  it("lets a tool win when its percentage is more negative", () => {
    const winner = selectBiggestPriceDrop([
      drop({ kind: "model", id: "m1", name: "Model", slug: "model", percentage: -12 }),
      drop({ kind: "tool", id: "t1", name: "Tool", slug: "tool", percentage: -40 }),
    ]);
    assert.equal(winner?.kind, "tool");
    assert.equal(winner?.percentage, -40);
    assert.equal(winner?.href, "/tools/tool");
  });

  it("skips incomplete previous/current prices", () => {
    const winner = selectBiggestPriceDrop([
      drop({ kind: "model", id: "m-bad", name: "Incomplete", slug: "incomplete", previous: null, current: 1, percentage: -90 }),
      drop({ kind: "model", id: "m-ok", name: "Complete", slug: "complete", percentage: -5 }),
    ]);
    assert.equal(winner?.id, "m-ok");
  });

  it("skips unverified tool events", () => {
    const winner = selectBiggestPriceDrop([
      drop({ kind: "tool", id: "t-unverified", name: "Unverified", slug: "unverified", percentage: -80, verified: false }),
      drop({ kind: "model", id: "m-ok", name: "Model", slug: "model", percentage: -8 }),
    ]);
    assert.equal(winner?.kind, "model");
    assert.equal(winner?.id, "m-ok");
  });

  it("skips candidates whose calendar day is not the intelligence day", () => {
    const winner = selectBiggestPriceDrop([
      drop({
        kind: "tool",
        id: "t-old",
        name: "Yesterday",
        slug: "yesterday",
        percentage: -99,
        effectiveDate: "2026-08-24",
        radarDate: "2026-08-25",
      }),
      drop({ kind: "model", id: "m-today", name: "Today", slug: "today", percentage: -3 }),
    ]);
    assert.equal(winner?.id, "m-today");
  });

  it("returns null when nothing is eligible", () => {
    assert.equal(selectBiggestPriceDrop([]), null);
    assert.equal(
      selectBiggestPriceDrop([
        drop({ kind: "tool", id: "t1", name: "Skip", verified: false, percentage: -50 }),
      ]),
      null,
    );
  });

  it("breaks equal percentages by preferring tool then name", () => {
    const winner = selectBiggestPriceDrop([
      drop({ kind: "model", id: "m1", name: "Zeta", slug: "zeta", percentage: -15 }),
      drop({ kind: "tool", id: "t1", name: "Alpha", slug: "alpha", percentage: -15 }),
    ]);
    assert.equal(winner?.kind, "tool");
    assert.equal(winner?.name, "Alpha");
  });
});

describe("madridDateKey and model dimension", () => {
  it("maps a late-UTC timestamp onto the next Madrid calendar day", () => {
    assert.equal(madridDateKey("2026-08-24T22:30:00.000Z"), "2026-08-25");
    assert.equal(madridDateKey("2026-08-25"), "2026-08-25");
  });

  it("keeps a same-Madrid-day tool event and drops a previous Madrid day", () => {
    const sameMadrid = selectBiggestPriceDrop([
      drop({
        kind: "tool",
        id: "t-madrid",
        name: "Madrid",
        slug: "madrid",
        percentage: -18,
        effectiveDate: "2026-08-24T22:30:00.000Z",
        radarDate: "2026-08-25",
      }),
    ]);
    assert.equal(sameMadrid?.id, "t-madrid");

    const previousMadrid = selectBiggestPriceDrop([
      drop({
        kind: "tool",
        id: "t-early",
        name: "Early",
        slug: "early",
        percentage: -18,
        effectiveDate: "2026-08-24T20:00:00.000Z",
        radarDate: "2026-08-25",
      }),
    ]);
    assert.equal(previousMadrid, null);
  });

  it("picks the more negative of eligible model input vs output dimensions", () => {
    const outputWins = pickModelDropDimension({
      input_price_change_percentage: -4,
      previous_input_price: 1,
      price_input_per_million: 0.96,
      output_price_change_percentage: -22,
      previous_output_price: 5,
      price_output_per_million: 3.9,
    });
    assert.equal(outputWins?.dimension, "output");
    assert.equal(outputWins?.percentage, -22);

    const inputOnly = pickModelDropDimension({
      input_price_change_percentage: -11,
      previous_input_price: 2,
      price_input_per_million: 1.78,
      output_price_change_percentage: -30,
      previous_output_price: null,
      price_output_per_million: 3,
    });
    assert.equal(inputOnly?.dimension, "input");
    assert.equal(inputOnly?.percentage, -11);
  });
});

describe("home caps and breakout", () => {
  it("caps lists without padding", () => {
    assert.equal(capHomeList([1, 2, 3, 4, 5, 6], HOME_CAPS.topRadar).length, 5);
    assert.equal(capHomeList([1, 2], HOME_CAPS.topTools).length, 2);
    assert.deepEqual(capHomeList(null, 5), []);
  });

  it("picks the first catalog item that is a real Breakout", () => {
    const items = [
      {
        id: "a",
        name: "Watch",
        type: "repo",
        radar_score: 70,
        trend_score: 70,
        developer_value_score: 70,
        hype_risk: 30,
        stars_gained: 10,
      },
      {
        id: "b",
        name: "Breakout",
        type: "repo",
        radar_score: 97,
        trend_score: 90,
        developer_value_score: 90,
        hype_risk: 20,
        stars_gained: 80,
        is_breakout: true,
      },
      {
        id: "c",
        name: "Later",
        type: "repo",
        radar_score: 99,
        trend_score: 99,
        developer_value_score: 99,
        hype_risk: 10,
        stars_gained: 12,
      },
    ] as RadarCatalogItem[];
    assert.equal(pickBreakout(items)?.id, "b");
    assert.equal(
      pickBreakout([
        {
          id: "x",
          name: "High score only",
          type: "repo",
          radar_score: 90,
          trend_score: 90,
          developer_value_score: 90,
          hype_risk: 20,
          stars_gained: 3,
        },
      ] as RadarCatalogItem[]),
      null,
    );
    assert.equal(pickBreakout([]), null);
  });
});

function catalog(partial: Partial<RadarCatalogItem> & Pick<RadarCatalogItem, "id" | "name">): RadarCatalogItem {
  const slug = partial.slug ?? partial.name.toLowerCase().replace(/\s+/g, "-");
  return {
    type: "repo",
    source: "github",
    url: null,
    slug,
    seo_title: null,
    seo_description: null,
    seo_indexable: true,
    content_updated_at: null,
    description: null,
    ai_summary: "Useful AI tooling for developers building agents and MCP servers.",
    why_it_matters: null,
    main_use_cases: null,
    stars: 1000,
    forks: null,
    installs: null,
    language: "TypeScript",
    provider: null,
    context_length: null,
    price_input: null,
    price_output: null,
    is_free: null,
    supports_tools: null,
    supports_reasoning: null,
    supports_structured_outputs: null,
    recommendation: "watch",
    category: null,
    first_seen: null,
    external_id: null,
    canonical_slug: null,
    install_url: null,
    version: null,
    is_remote: null,
    trend_score: 70,
    developer_value_score: 72,
    hype_risk: 25,
    radar_score: 70,
    radar_priority: "watch",
    stars_gained: 10,
    stars_growth_percentage: 15,
    installs_gained: null,
    installs_growth_percentage: null,
    weekly_rank: null,
    price_input_per_million: null,
    price_output_per_million: null,
    is_breakout: false,
    ...partial,
  } as RadarCatalogItem;
}

describe("pickTopSignals", () => {
  it("returns at most five labeled cross-category signals", () => {
    const items = [
      catalog({ id: "a", name: "Alpha Repo", stars_growth_percentage: 30, stars_gained: 60 }),
      catalog({ id: "b", name: "Beta Repo", type: "skill", stars_growth_percentage: 28, stars_gained: 55, installs_growth_percentage: 28, installs_gained: 55 }),
      catalog({ id: "c", name: "Gamma Repo", radar_score: 82, stars_growth_percentage: 14 }),
      catalog({ id: "d", name: "Delta Repo", radar_score: 78, stars_growth_percentage: 13 }),
      catalog({ id: "e", name: "Epsilon Repo", radar_score: 76, stars_growth_percentage: 12 }),
      catalog({ id: "f", name: "Zeta Repo", radar_score: 74, stars_growth_percentage: 11 }),
    ];
    const signals = pickTopSignals(items);
    assert.ok(signals.length <= 5);
    assert.ok(signals.every((signal) => signal.signalType));
  });

  it("excludes ids in the exclude set", () => {
    const items = [catalog({ id: "skip", name: "Skip Me" }), catalog({ id: "keep", name: "Keep Me" })];
    const signals = pickTopSignals(items, new Set(["skip"]));
    assert.ok(signals.every((signal) => signal.id !== "skip"));
  });

  it("returns empty when no items qualify", () => {
    assert.deepEqual(pickTopSignals([catalog({ id: "low", name: "Low", radar_score: 10, stars_growth_percentage: 1, stars_gained: 1 })]), []);
  });
});

function biggestDrop(
  partial: Partial<PriceDropCandidateInput> & Pick<PriceDropCandidateInput, "kind" | "id" | "name">,
): BiggestPriceDrop {
  const mapped = toBiggestPriceDrop(drop(partial));
  assert.ok(mapped);
  return mapped;
}

describe("pickBiggestChange", () => {
  it("prefers signal_events when provided", () => {
    const change = pickBiggestChange({
      priceDrop: biggestDrop({ kind: "model", id: "m1", name: "Cheap Model", slug: "cheap-model", percentage: -30 }),
      catalog: [catalog({ id: "r1", name: "Growing Repo", stars_growth_percentage: 26, stars_gained: 51 })],
      signalEvent: {
        id: "evt-1",
        signalType: "adoption_spike",
        entityType: "repo",
        entityId: "r2",
        entitySlug: "spike-repo",
        title: "Spike Repo",
        summary: "Strong adoption move",
        magnitude: 40,
        detectedAt: "2026-08-26T10:00:00.000Z",
        verified: true,
        sourceTable: "radar_growth",
        sourceId: "g1",
        href: "/repositories/spike-repo",
      },
    });
    assert.equal(change?.name, "Spike Repo");
    assert.equal(change?.changeKind, "growth_spike");
  });

  it("prefers a verified price drop over moderate growth when no signal event", () => {
    const change = pickBiggestChange({
      priceDrop: biggestDrop({ kind: "model", id: "m1", name: "Cheap Model", slug: "cheap-model", percentage: -30 }),
      catalog: [catalog({ id: "r1", name: "Growing Repo", stars_growth_percentage: 26, stars_gained: 51 })],
    });
    assert.equal(change?.changeKind, "price_drop");
    assert.equal(change?.name, "Cheap Model");
  });

  it("returns null when no price drop or growth qualifies", () => {
    assert.equal(
      pickBiggestChange({
        priceDrop: null,
        catalog: [catalog({ id: "flat", name: "Flat Repo", stars_growth_percentage: 2, stars_gained: 1 })],
      }),
      null,
    );
  });
});

describe("pickCostOpportunity", () => {
  it("returns null without a verified price drop", () => {
    assert.equal(pickCostOpportunity(null, null), null);
  });

  it("maps a verified drop into a cost opportunity card", () => {
    const opportunity = pickCostOpportunity(
      biggestDrop({ kind: "tool", id: "t1", name: "Tool Pro", slug: "tool-pro", percentage: -18 }),
      catalog({ id: "t1", name: "Tool Pro", type: "tool", verification_status: "VERIFIED", pricing_verified_at: "2026-08-25T10:00:00.000Z" }),
    );
    assert.equal(opportunity?.name, "Tool Pro");
    assert.equal(opportunity?.percentage, -18);
    assert.equal(opportunity?.kind, "tool");
  });
});
