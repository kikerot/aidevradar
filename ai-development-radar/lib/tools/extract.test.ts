import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mergePricingExtract, sanitizeLlmExtract } from "@/lib/tools/extract";

const DATA = "hobby is free. pro is $20 / month. enterprise is custom pricing. limited agent requests.";

describe("verified pricing extract", () => {
  it("parses a numeric monthly price from official text", () => {
    const extracted = mergePricingExtract(DATA);
    assert.ok(extracted.plans.some((plan) => plan.price === 20 && plan.billing_period === "monthly"));
  });

  it("nulls enterprise prices and invented free-limit numbers", () => {
    const sanitized = sanitizeLlmExtract(
      {
        confidence: 0.9,
        pricing_labels: ["ENTERPRISE"],
        unknown_numeric_limits: false,
        plans: [
          {
            plan_name: "Enterprise",
            price: 99,
            is_enterprise: true,
            free_limit_text: "Limited Agent requests",
            free_limit_value: 500,
          },
        ],
      },
      DATA,
    );
    const enterprise = sanitized.plans.find((plan) => plan.plan_name === "Enterprise");
    assert.equal(enterprise?.price, null);
    assert.equal(enterprise?.free_limit_value, null);
  });

  it("drops LLM prices that are not literal in DATA", () => {
    const sanitized = sanitizeLlmExtract(
      {
        confidence: 1,
        pricing_labels: ["PAID_ONLY"],
        unknown_numeric_limits: false,
        plans: [{ plan_name: "Secret", price: 999, is_enterprise: false }],
      },
      DATA,
    );
    assert.equal(sanitized.plans[0]?.price, null);
  });
});
