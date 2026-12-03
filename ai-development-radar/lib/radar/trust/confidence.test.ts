import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { dataConfidence } from "@/lib/radar/trust/confidence";
import type { TrustInput } from "@/lib/radar/trust/types";

function input(partial: Partial<TrustInput> & { type: string }): TrustInput {
  return partial as TrustInput;
}

describe("dataConfidence", () => {
  it("returns incomplete when readiness unavailable", () => {
    assert.equal(dataConfidence(input({ type: "repo" })), "incomplete");
  });

  it("returns low when analysis pending", () => {
    assert.equal(
      dataConfidence(
        input({
          type: "repo",
          trend_score: 80,
          developer_value_score: 80,
          hype_risk: 20,
          analysis_status: "pending",
        }),
      ),
      "low",
    );
  });

  it("returns high for verified ready tools", () => {
    assert.equal(
      dataConfidence(
        input({
          type: "tool",
          developer_value_score: 80,
          adoption_score: 70,
          updates_score: 65,
          price_value_score: 72,
          analysis_status: "complete",
          verification_status: "VERIFIED",
        }),
      ),
      "high",
    );
  });

  it("returns medium for unverified ready tools", () => {
    assert.equal(
      dataConfidence(
        input({
          type: "tool",
          developer_value_score: 80,
          adoption_score: 70,
          updates_score: 65,
          price_value_score: 72,
          analysis_status: "complete",
          verification_status: "STALE",
        }),
      ),
      "medium",
    );
  });

  it("returns high for ready videos", () => {
    assert.equal(
      dataConfidence(
        input({
          type: "video",
          youtube_impact_score: 80,
          developer_relevance_score: 70,
          analysis_status: "complete",
        }),
      ),
      "high",
    );
  });
});
