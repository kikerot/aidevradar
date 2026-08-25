import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  hostnameOf,
  normalizeHomepage,
  officialDomain,
  sameOfficialDomain,
} from "@/lib/tools/url";

describe("url canonicalize", () => {
  it("strips www, tracking params, hash, and trailing slash", () => {
    assert.equal(
      officialDomain("https://www.Cursor.com/pricing?utm_source=x#plans"),
      "cursor.com",
    );
    assert.equal(
      normalizeHomepage("https://www.Cursor.com/?utm_medium=cpc"),
      "https://cursor.com/",
    );
  });

  it("treats http/https and www as the same official domain", () => {
    assert.equal(
      sameOfficialDomain("http://www.n8n.io/pricing", "https://n8n.io/docs"),
      true,
    );
    assert.equal(hostnameOf("github.com/features/copilot"), "github.com");
  });

  it("does not invent a domain from empty or garbage input", () => {
    assert.equal(officialDomain(""), null);
    assert.equal(officialDomain("not a url"), null);
    assert.equal(normalizeHomepage(""), null);
  });
});
