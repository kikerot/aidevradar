import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  newsDirectoryImpliesNoindex,
  parseNewsDirectoryQuery,
} from "@/lib/news/filters";

describe("news directory filters", () => {
  it("marks page=2 and category as noindex", () => {
    assert.equal(newsDirectoryImpliesNoindex({ category: null, page: 2 }), true);
    assert.equal(
      newsDirectoryImpliesNoindex({ category: "ai-hardware", page: 1 }),
      true,
    );
    assert.equal(newsDirectoryImpliesNoindex({ category: null, page: 1 }), false);
  });

  it("parses category only when in active set", () => {
    const q = parseNewsDirectoryQuery(
      new URLSearchParams("category=ai-hardware&page=2"),
      ["ai-hardware"],
    );
    assert.equal(q.category, "ai-hardware");
    assert.equal(q.page, 2);
    assert.equal(q.noindex, true);
    const ignored = parseNewsDirectoryQuery(
      new URLSearchParams("category=not-real"),
      ["ai-hardware"],
    );
    assert.equal(ignored.category, null);
  });
});
