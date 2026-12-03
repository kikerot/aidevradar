import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { assertValidStatusCombination } from "@/lib/radar/trust/validate-status";

describe("assertValidStatusCombination", () => {
  it("rejects breakout without ready readiness", () => {
    assert.equal(
      assertValidStatusCombination({
        radarLevel: "breakout",
        scoreReadiness: "preliminary",
        dataConfidence: "medium",
        authoritativeScore: 97,
      }),
      false,
    );
  });

  it("rejects breakout with incomplete confidence", () => {
    assert.equal(
      assertValidStatusCombination({
        radarLevel: "breakout",
        scoreReadiness: "ready",
        dataConfidence: "incomplete",
        authoritativeScore: 97,
      }),
      false,
    );
  });

  it("rejects editor pick with unavailable readiness", () => {
    assert.equal(
      assertValidStatusCombination({
        radarLevel: "watch",
        scoreReadiness: "unavailable",
        dataConfidence: "incomplete",
        isEditorPick: true,
      }),
      false,
    );
  });

  it("rejects must_try band without authoritative score when unavailable", () => {
    assert.equal(
      assertValidStatusCombination({
        radarLevel: "must_try",
        scoreReadiness: "unavailable",
        dataConfidence: "incomplete",
        authoritativeScore: null,
      }),
      false,
    );
  });

  it("allows valid ready breakout", () => {
    assert.equal(
      assertValidStatusCombination({
        radarLevel: "breakout",
        scoreReadiness: "ready",
        dataConfidence: "high",
        authoritativeScore: 97,
      }),
      true,
    );
  });
});
