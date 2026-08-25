import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  coercePlanPrice,
  pricingAuthority,
  uniquePricingLabels,
} from "@/lib/tools/pricing";

describe("pricing labels", () => {
  it("allows multiple labels at once instead of a single free boolean", () => {
    const labels = uniquePricingLabels([
      "SELF_HOSTED_FREE",
      "PAID_ONLY",
      "BYOK",
      "PAID_ONLY",
    ]);
    assert.deepEqual(labels, ["SELF_HOSTED_FREE", "PAID_ONLY", "BYOK"]);
  });

  it("never uses is_free as the Tools source of truth", () => {
    assert.deepEqual(
      pricingAuthority({ is_free: true, pricing_labels: ["PAID_ONLY"] }),
      ["PAID_ONLY"],
    );
    assert.deepEqual(
      pricingAuthority({ is_free: false, pricing_labels: ["FREE_WITH_LIMITS", "FREE_TRIAL"] }),
      ["FREE_WITH_LIMITS", "FREE_TRIAL"],
    );
  });

  it("keeps enterprise and custom prices null", () => {
    assert.equal(coercePlanPrice({ price: 99, isEnterprise: true }), null);
    assert.equal(coercePlanPrice({ price: 20, isCustomPricing: true }), null);
    assert.equal(coercePlanPrice({ price: 20 }), 20);
    assert.equal(coercePlanPrice({ price: null }), null);
  });

  it("does not guess UNKNOWN into FREE or PAID_ONLY", () => {
    assert.deepEqual(uniquePricingLabels(["UNKNOWN"]), ["UNKNOWN"]);
    assert.deepEqual(pricingAuthority({ is_free: true, pricing_labels: ["UNKNOWN"] }), [
      "UNKNOWN",
    ]);
  });
});
