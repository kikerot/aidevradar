import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ALL_SIGNAL_TYPES,
  CAUTION_SIGNAL_TYPES,
  POSITIVE_SIGNAL_TYPES,
  mapGrowthSignal,
  mapLlmPriceChange,
  mapNewsSignal,
  mapToolEventType,
  signalPolarity,
} from "@/lib/radar/signals/taxonomy";

describe("signal taxonomy", () => {
  it("covers positive and caution types without overlap", () => {
    const positive = new Set(POSITIVE_SIGNAL_TYPES);
    for (const type of CAUTION_SIGNAL_TYPES) {
      assert.equal(positive.has(type as (typeof POSITIVE_SIGNAL_TYPES)[number]), false);
    }
    assert.equal(ALL_SIGNAL_TYPES.length, POSITIVE_SIGNAL_TYPES.length + CAUTION_SIGNAL_TYPES.length);
  });

  it("maps tool events to unified slugs", () => {
    assert.equal(mapToolEventType("PRICE_DECREASE"), "price_drop");
    assert.equal(mapToolEventType("PRICE_INCREASE"), "price_increase");
    assert.equal(mapToolEventType("FREE_LIMIT_DECREASE"), "free_tier_reduced");
    assert.equal(mapToolEventType("NEW_FREE_PLAN"), "free_tier_improved");
    assert.equal(mapToolEventType("MAJOR_RELEASE"), "new_release");
    assert.equal(mapToolEventType("DEPRECATION"), "losing_momentum");
  });

  it("maps LLM price deltas with floor", () => {
    assert.deepEqual(mapLlmPriceChange(-2, 0.1), { signalType: "price_drop", magnitude: -2 });
    assert.deepEqual(mapLlmPriceChange(0.2, 3), { signalType: "price_increase", magnitude: 3 });
    assert.equal(mapLlmPriceChange(0.1, -0.2), null);
  });

  it("maps growth thresholds", () => {
    assert.equal(mapGrowthSignal(30, 10), "adoption_spike");
    assert.equal(mapGrowthSignal(15, 10), "accelerating");
    assert.equal(mapGrowthSignal(-20, 0), "cooling");
    assert.equal(mapGrowthSignal(5, -40), "losing_momentum");
    assert.equal(mapGrowthSignal(5, 0), null);
  });

  it("maps news impact floor", () => {
    assert.equal(mapNewsSignal(59), null);
    assert.equal(mapNewsSignal(80), "new_release");
    assert.equal(mapNewsSignal(95, true), "breakout");
  });

  it("assigns polarity", () => {
    assert.equal(signalPolarity("price_drop"), "positive");
    assert.equal(signalPolarity("price_increase"), "caution");
    assert.equal(signalPolarity("cooling"), "caution");
  });
});
