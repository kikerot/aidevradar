import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isBreakout } from "@/lib/radar/levels";
import { isToolBreakout } from "@/lib/tools/breakout";

describe("tools BREAKOUT fail-closed", () => {
  it("does not treat score ≥95 as breakout without an extra signal", () => {
    assert.equal(isToolBreakout(97), false);
    assert.equal(isToolBreakout(97, null), false);
    assert.equal(isToolBreakout(97, {}), false);
    assert.equal(isToolBreakout(94, { importantLaunch: true }), false);
    assert.equal(isToolBreakout(95, { importantLaunch: true }), true);
    assert.equal(isToolBreakout(100, { exceptionalAdoption: true }), true);
  });

  it("isBreakout is fail-closed when signals are omitted", () => {
    assert.equal(isBreakout(97), false);
    assert.equal(isBreakout(97, undefined), false);
    assert.equal(isBreakout(97, { starsGained: 60 }), true);
  });
});
