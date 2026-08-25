import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { applyPricingExtract, inspectFetchedSource } from "@/lib/tools/pipeline";
import type { ExtractedPlan } from "@/lib/tools/extract";

const CURRENT: ExtractedPlan[] = [
  {
    plan_name: "Pro",
    plan_slug: "pro",
    price: 20,
    currency: "USD",
    billing_period: "monthly",
    is_free: false,
    is_trial: false,
    is_enterprise: false,
    is_custom_pricing: false,
    trial_days: null,
    free_limit_value: null,
    free_limit_unit: null,
    free_limit_period: null,
    free_limit_text: null,
  },
];

const PRICING_HTML = `<html><nav>cookies</nav><main>Hobby is free. Pro is $20 / month.</main></html>`;

describe("collector pipeline", () => {
  it("keeps last verified plans when the official fetch fails", () => {
    const inspection = inspectFetchedSource({
      httpStatus: 503,
      body: "",
      sourceType: "pricing",
      currentPlans: CURRENT,
    });
    assert.equal(inspection.fetchFailed, true);
    assert.equal(inspection.keepExistingPlans, true);
    assert.equal(inspection.shouldRunLlm, false);
    assert.equal(inspection.sourceStatus, "source_unavailable");

    const applied = applyPricingExtract({
      inspection,
      currentPlans: CURRENT,
      llmRaw: { plans: [{ plan_name: "Wiped", price: null }] },
    });
    assert.equal(applied.keepExistingPlans, true);
    assert.equal(applied.plans[0]?.price, 20);
    assert.equal(applied.events.length, 0);
  });

  it("skips LLM when the pricing region hash is unchanged", () => {
    const first = inspectFetchedSource({
      httpStatus: 200,
      body: PRICING_HTML,
      sourceType: "pricing",
      currentPlans: CURRENT,
    });
    const second = inspectFetchedSource({
      httpStatus: 200,
      body: `<html><nav>new banner</nav><main>Hobby is free. Pro is $20 / month.</main></html>`,
      sourceType: "pricing",
      previousContentHash: first.hash?.contentHash,
      previousRegionHash: first.hash?.regionHash,
      currentPlans: CURRENT,
    });
    assert.equal(second.shouldRunLlm, false);
    assert.equal(second.parseStatus, "skipped_unchanged");
  });

  it("records a price change event when official text changes", () => {
    const inspection = inspectFetchedSource({
      httpStatus: 200,
      body: `<html><main>Hobby is free. Pro is $25 / month.</main></html>`,
      sourceType: "pricing",
      currentPlans: CURRENT,
    });
    const applied = applyPricingExtract({
      inspection,
      currentPlans: CURRENT,
      llmRaw: {
        radar_score: 100,
        confidence: 0.8,
        pricing_labels: ["PAID_ONLY"],
        unknown_numeric_limits: false,
        plans: [{ plan_name: "Pro", plan_slug: "pro", price: 25, is_free: false }],
      },
    });
    assert.equal(applied.keepExistingPlans, false);
    assert.ok(applied.events.some((event) => event.event_type === "PRICE_INCREASE"));
    assert.notEqual(applied.radarScore, 100);
    assert.equal(applied.isBreakout, false);
  });
});
