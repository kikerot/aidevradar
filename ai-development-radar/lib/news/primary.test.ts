import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { pickPrimarySource } from "@/lib/news/primary";

describe("primary source preference", () => {
  it("prefers official over specialist and never HN when official exists", () => {
    const primary = pickPrimarySource([
      {
        id: "hn",
        authorityTier: "community",
        sourceRole: "COMMUNITY",
        url: "https://news.ycombinator.com/item?id=1",
      },
      {
        id: "infoq",
        authorityTier: "specialist",
        sourceRole: "ANALYSIS",
        url: "https://www.infoq.com/news/x",
      },
      {
        id: "apple",
        authorityTier: "official",
        sourceRole: "PRIMARY",
        url: "https://www.apple.com/newsroom/x",
      },
    ]);
    assert.equal(primary?.id, "apple");
  });
});
