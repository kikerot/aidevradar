import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { classifyPricingUrlAuthority } from "@/lib/ops/tier2-hosts";

describe("tier2 pricing URL heuristic", () => {
  it("marks Product Hunt as Tier-2", () => {
    const r = classifyPricingUrlAuthority("https://www.producthunt.com/products/cursor");
    assert.equal(r.authoritative, false);
    assert.equal(r.tier, "tier2");
  });

  it("marks vendor pricing as Tier-1", () => {
    const r = classifyPricingUrlAuthority("https://cursor.com/pricing", "cursor.com");
    assert.equal(r.authoritative, true);
    assert.equal(r.tier, "tier1");
  });

  it("flags off-domain alternative pages", () => {
    const r = classifyPricingUrlAuthority(
      "https://example-reviews.com/best-cursor-alternatives",
      "cursor.com",
    );
    assert.equal(r.authoritative, false);
  });
});
