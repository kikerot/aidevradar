import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { toolLogoUrl } from "@/lib/tools/logo";

describe("tool logo host allowlist", () => {
  it("allows https logos on the official domain only", () => {
    assert.equal(
      toolLogoUrl("https://cursor.com/favicon.ico", "cursor.com"),
      "https://cursor.com/favicon.ico",
    );
    assert.equal(toolLogoUrl("https://www.cursor.com/logo.png", "cursor.com"), "https://www.cursor.com/logo.png");
  });

  it("rejects CDN wildcards, http, and missing official domain", () => {
    assert.equal(toolLogoUrl("https://cdn.example.com/cursor.png", "cursor.com"), null);
    assert.equal(toolLogoUrl("http://cursor.com/logo.png", "cursor.com"), null);
    assert.equal(toolLogoUrl("https://cursor.com/logo.png", null), null);
    assert.equal(toolLogoUrl(null, "cursor.com"), null);
  });
});
