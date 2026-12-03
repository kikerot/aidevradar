import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { scoreReadiness } from "@/lib/radar/trust/readiness";
import type { TrustInput } from "@/lib/radar/trust/types";

function input(partial: Partial<TrustInput> & { type: string }): TrustInput {
  return partial as TrustInput;
}

describe("scoreReadiness", () => {
  it("marks repo ready when trend, value and hype are present", () => {
    assert.equal(
      scoreReadiness(
        input({
          type: "repo",
          trend_score: 80,
          developer_value_score: 75,
          hype_risk: 30,
        }),
      ),
      "ready",
    );
  });

  it("marks repo preliminary with only trend", () => {
    assert.equal(scoreReadiness(input({ type: "repo", trend_score: 70 })), "preliminary");
  });

  it("marks repo unavailable when analysis failed", () => {
    assert.equal(
      scoreReadiness(
        input({
          type: "repo",
          trend_score: 90,
          developer_value_score: 90,
          hype_risk: 10,
          analysis_status: "failed",
        }),
      ),
      "unavailable",
    );
  });

  it("marks tool ready when core dimensions exist", () => {
    assert.equal(
      scoreReadiness(
        input({
          type: "tool",
          developer_value_score: 80,
          adoption_score: 70,
          updates_score: 65,
          price_value_score: 72,
        }),
      ),
      "ready",
    );
  });

  it("marks tool preliminary with partial dimensions", () => {
    assert.equal(
      scoreReadiness(input({ type: "tool", developer_value_score: 50 })),
      "preliminary",
    );
  });

  it("marks video ready with impact and relevance", () => {
    assert.equal(
      scoreReadiness(
        input({
          type: "video",
          youtube_impact_score: 70,
          developer_relevance_score: 65,
        }),
      ),
      "ready",
    );
  });

  it("marks skill/mcp/llm like catalog families", () => {
    for (const type of ["skill", "mcp", "llm"] as const) {
      assert.equal(
        scoreReadiness(
          input({
            type,
            trend_score: 1,
            developer_value_score: 2,
            hype_risk: 3,
          }),
        ),
        "ready",
      );
    }
  });
});
