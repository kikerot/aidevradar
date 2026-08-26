import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  contentHash,
  decideSourceExtraction,
  extractPricingRegion,
} from "@/lib/tools/hash";

const PRICE_BLOCK = "Hobby is free. Pro is $20 / month. Enterprise is custom pricing.";

function page(nav: string, price = PRICE_BLOCK, footer = "copyright 2026"): string {
  return `<html><nav>${nav}</nav><main><h1>Pricing</h1><p>${price}</p></main><footer>${footer}</footer></html>`;
}

describe("region vs full-page hash", () => {
  it("skips LLM when only cookie/nav chrome changes", () => {
    const first = decideSourceExtraction({
      rawBody: page("accept cookies"),
      sourceType: "pricing",
    });
    assert.equal(first.action, "extract_region");
    assert.equal(first.shouldRunLlm, true);
    assert.equal(first.regionIsolated, true);

    const second = decideSourceExtraction({
      rawBody: page("reject analytics banner"),
      sourceType: "pricing",
      previousContentHash: first.contentHash,
      previousRegionHash: first.regionHash,
    });
    assert.equal(second.action, "skip");
    assert.equal(second.shouldRunLlm, false);
    assert.equal(second.reason, "region_unchanged");
    assert.equal(second.regionHash, first.regionHash);
    assert.notEqual(second.contentHash, first.contentHash);
  });

  it("extracts when the pricing region changes", () => {
    const first = decideSourceExtraction({
      rawBody: page("nav", PRICE_BLOCK),
      sourceType: "pricing",
    });
    const changed = decideSourceExtraction({
      rawBody: page("nav", "Hobby is free. Pro is $25 / month. Enterprise is custom pricing."),
      sourceType: "pricing",
      previousContentHash: first.contentHash,
      previousRegionHash: first.regionHash,
    });
    assert.equal(changed.action, "extract_region");
    assert.equal(changed.shouldRunLlm, true);
    assert.notEqual(changed.regionHash, first.regionHash);
  });

  it("uses full-page hash only when a pricing region cannot be isolated", () => {
    const about = "<html><body>We build developer tools. Contact sales.</body></html>";
    const first = decideSourceExtraction({
      rawBody: about,
      sourceType: "pricing",
    });
    assert.equal(first.regionIsolated, false);
    assert.equal(first.action, "extract_full");

    const same = decideSourceExtraction({
      rawBody: about,
      sourceType: "pricing",
      previousContentHash: first.contentHash,
      previousRegionHash: first.regionHash,
    });
    assert.equal(same.action, "skip");
    assert.equal(same.shouldRunLlm, false);

    const moved = decideSourceExtraction({
      rawBody: "<html><body>We now also host workshops. Contact sales.</body></html>",
      sourceType: "pricing",
      previousContentHash: first.contentHash,
      previousRegionHash: first.regionHash,
    });
    assert.equal(moved.action, "extract_full");
    assert.equal(moved.shouldRunLlm, true);
  });

  it("does not send homepage/docs chrome to the LLM", () => {
    const decision = decideSourceExtraction({
      rawBody: page("home") + " docs index",
      sourceType: "docs",
    });
    assert.equal(decision.shouldRunLlm, false);
    assert.equal(decision.action, "skip");
  });

  it("hashes normalized text so markup noise is not enough to extract", () => {
    assert.equal(
      contentHash("<p>Pro is $20 / month</p>"),
      contentHash("Pro is $20 / month"),
    );
    assert.equal(extractPricingRegion(page("x")).isolated, true);
  });

  it("re-extracts pricing when hashes match but the tool still has no plans", () => {
    const first = decideSourceExtraction({
      rawBody: page("nav"),
      sourceType: "pricing",
    });
    const locked = decideSourceExtraction({
      rawBody: page("nav"),
      sourceType: "pricing",
      previousContentHash: first.contentHash,
      previousRegionHash: first.regionHash,
      hasExistingPlans: true,
    });
    assert.equal(locked.shouldRunLlm, false);
    assert.equal(locked.reason, "region_unchanged");

    const unlock = decideSourceExtraction({
      rawBody: page("nav"),
      sourceType: "pricing",
      previousContentHash: first.contentHash,
      previousRegionHash: first.regionHash,
      hasExistingPlans: false,
    });
    assert.equal(unlock.shouldRunLlm, true);
    assert.equal(unlock.reason, "empty_plans_force");
    assert.equal(unlock.action, "extract_region");
  });
});
