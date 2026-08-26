import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { duplicateKeysForCreate, matchesExistingTool } from "@/lib/ops/duplicates";

describe("ops duplicate hard-block keys", () => {
  it("builds name and domain keys", () => {
    const keys = duplicateKeysForCreate({
      name: "Claude Code",
      homepageUrl: "https://www.anthropic.com/claude-code",
    });
    assert.equal(keys.nameKey, "claude-code");
    assert.equal(keys.domainKey, "anthropic.com");
  });

  it("matches by name alias", () => {
    const keys = duplicateKeysForCreate({ name: "Claude Code" });
    const hit = matchesExistingTool(keys, [
      {
        id: "1",
        slug: "claude-code",
        name: "Claude Code",
        official_domain: null,
        name_alias: "claude-code",
      },
    ]);
    assert.equal(hit?.reason, "name");
    assert.equal(hit?.slug, "claude-code");
  });

  it("matches by official domain", () => {
    const keys = duplicateKeysForCreate({
      name: "Other Name",
      homepageUrl: "https://cursor.com",
    });
    const hit = matchesExistingTool(keys, [
      {
        id: "2",
        slug: "cursor",
        name: "Cursor",
        official_domain: "cursor.com",
        name_alias: "cursor",
      },
    ]);
    assert.equal(hit?.reason, "domain");
  });
});
