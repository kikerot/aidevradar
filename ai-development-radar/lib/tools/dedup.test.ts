import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolveAliasConflict } from "@/lib/tools/dedup";
import { nameAliasKey } from "@/lib/tools/canonicalize";

describe("dedup merge", () => {
  it("keeps the earliest first_seen when aliases collide", () => {
    const result = resolveAliasConflict({
      existing: { id: "older", firstSeen: "2026-01-01T00:00:00.000Z" },
      incomingId: "newer",
      incomingFirstSeen: "2026-08-01T00:00:00.000Z",
    });
    assert.equal(result.action, "merge");
    assert.equal(result.keepId, "older");
    assert.equal(result.absorbId, "newer");
    assert.equal(result.firstSeen, "2026-01-01T00:00:00.000Z");
  });

  it("treats Claude Code name variants as merge keys, not extra tools", () => {
    assert.equal(nameAliasKey("Claude Code"), nameAliasKey("claude-code"));
  });
});
