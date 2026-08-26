import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isNewsBreakout } from "@/lib/news/breakout";

describe("news breakout", () => {
  it("is fail-closed when score is 97 and flags are empty", () => {
    assert.equal(isNewsBreakout(97, {}), false);
    assert.equal(isNewsBreakout(97, null), false);
    assert.equal(isNewsBreakout(97), false);
  });

  it("requires score >= 95 and an extra flag", () => {
    assert.equal(isNewsBreakout(94, { majorPlatformLaunch: true }), false);
    assert.equal(isNewsBreakout(97, { majorPlatformLaunch: true }), true);
    assert.equal(isNewsBreakout(96, { exceptionalVelocity: true }), true);
  });
});
