import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  capHomeList,
  HOME_CAPS,
  madridDateKey,
  pickBreakout,
  pickEditorPick,
  pickModelDropDimension,
  selectBiggestPriceDrop,
  type PriceDropCandidateInput,
} from "@/lib/radar/home-map";
import type { RadarCatalogItem, RadarRecommendation } from "@/lib/radar/types";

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
      { id: "a", name: "Watch", radar_score: 70, stars_gained: 10 },
      { id: "b", name: "Breakout", radar_score: 97, stars_gained: 80 },
      { id: "c", name: "Later", radar_score: 99, stars_gained: 12 },
    ] as RadarCatalogItem[];
    assert.equal(pickBreakout(items)?.id, "b");
    assert.equal(pickBreakout([{ id: "x", name: "No", radar_score: 90 }] as RadarCatalogItem[])?.id, "x");
    assert.equal(pickBreakout([]), null);
  });
});
