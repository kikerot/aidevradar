import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { normalizeArticleUrl } from "@/lib/news/url";

describe("normalizeArticleUrl", () => {
  it("strips utm and fbclid but keeps content id=", () => {
    assert.equal(
      normalizeArticleUrl(
        "https://www.apple.com/newsroom/2026/01/mac/?utm_source=x&fbclid=1&id=42",
      ),
      "https://apple.com/newsroom/2026/01/mac?id=42",
    );
  });

  it("drops trailing slash except root", () => {
    assert.equal(
      normalizeArticleUrl("https://developer.nvidia.com/blog/foo/"),
      "https://developer.nvidia.com/blog/foo",
    );
  });

  it("rejects non-http schemes", () => {
    assert.equal(normalizeArticleUrl("file:///etc/passwd"), null);
  });
});
