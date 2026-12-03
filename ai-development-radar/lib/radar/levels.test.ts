import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isBreakout } from "@/lib/radar/levels";
import { isCatalogBreakout } from "@/lib/radar/trust/publication-gate";
import type { RadarCatalogItem } from "@/lib/radar/types";

describe("catalog breakout fail-closed", () => {
  it("isBreakout returns false without exceptional signals", () => {
    assert.equal(isBreakout(97), false);
    assert.equal(isBreakout(97, { growthPercentage: 5 }), false);
  });

  it("isBreakout returns true with exceptional catalog signals", () => {
    assert.equal(isBreakout(97, { starsGained: 80 }), true);
    assert.equal(isBreakout(97, { growthPercentage: 30 }), true);
  });

  it("isCatalogBreakout requires ready score and exceptional signal", () => {
    const highScoreOnly = {
      id: "1",
      name: "High",
      type: "repo",
      radar_score: 99,
      trend_score: 90,
      developer_value_score: 90,
      hype_risk: 20,
      stars_gained: 5,
    } as RadarCatalogItem;
    assert.equal(isCatalogBreakout(highScoreOnly), false);

    const breakout = {
      ...highScoreOnly,
      stars_gained: 80,
      is_breakout: true,
    } as RadarCatalogItem;
    assert.equal(isCatalogBreakout(breakout), true);
  });

  it("isCatalogBreakout rejects incomplete tool scores", () => {
    const tool = {
      id: "t1",
      name: "Tool",
      type: "tool",
      radar_score: 96,
      developer_value_score: 90,
      is_breakout: true,
    } as RadarCatalogItem;
    assert.equal(isCatalogBreakout(tool), false);
  });
});
