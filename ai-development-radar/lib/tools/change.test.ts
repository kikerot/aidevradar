import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { percentageChange } from "@/lib/tools/change";

describe("percentage change", () => {
  it("computes percent when both values are numeric and previous is non-zero", () => {
    assert.equal(percentageChange(20, 25), 25);
    assert.equal(percentageChange(20, 10), -50);
  });

  it("is null-safe and divide-by-zero safe", () => {
    assert.equal(percentageChange(null, 10), null);
    assert.equal(percentageChange(10, null), null);
    assert.equal(percentageChange(0, 10), null);
    assert.equal(percentageChange(undefined, undefined), null);
  });
});
