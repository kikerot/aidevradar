import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mentionUniqueKey, passesNewsPrefilter } from "@/lib/news/prefilter";

describe("news prefilter", () => {
  it("builds stable mention keys", () => {
    assert.equal(
      mentionUniqueKey("src", "https://a.com/x"),
      "src::https://a.com/x",
    );
  });

  it("drops consumer PR and keeps developer API news", () => {
    assert.equal(
      passesNewsPrefilter({
        title: "Celebrity AI selfie app goes viral",
        description: "stock price soars",
      }),
      false,
    );
    assert.equal(
      passesNewsPrefilter({
        title: "OpenAI ships new developer API for agents",
        description: "SDK and MCP support",
        ageHours: 5,
      }),
      true,
    );
    assert.equal(
      passesNewsPrefilter({
        title: "How to evaluate LLMs before production",
        ageHours: 9,
      }),
      true,
    );
  });
});
