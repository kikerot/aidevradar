import { test } from "node:test";
import assert from "node:assert/strict";
import { estimateTokenCost, safeSourceUrl } from "./comparison-cost";
test("cost uses USD per million tokens and preserves zero prices", () => {
  assert.equal(estimateTokenCost(2, 10, 10000, 2000), 0.04);
  assert.equal(estimateTokenCost(0, 0, 10000, 2000), 0);
});
test("unknown or invalid costs are not treated as free", () => {
  assert.equal(estimateTokenCost(null, 10, 10000, 2000), null);
  assert.equal(estimateTokenCost(-1, 10, 10000, 2000), null);
});
test("only safe HTTPS source links are returned", () => {
  assert.equal(safeSourceUrl("javascript:alert(1)"), null);
  assert.equal(safeSourceUrl("https://example.com/model"), "https://example.com/model");
});
