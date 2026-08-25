import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  domainAliasKey,
  githubRepoKey,
  nameAliasKey,
} from "@/lib/tools/canonicalize";

describe("alias merge keys", () => {
  it("merges Claude Code name variants that slug to the same key", () => {
    assert.equal(nameAliasKey("Claude Code"), nameAliasKey("claude-code"));
    assert.equal(nameAliasKey("Claude Code"), "claude-code");
  });

  it("keeps a distinct alias key for Anthropic Claude Code until stored as an alias", () => {
    assert.notEqual(nameAliasKey("Anthropic Claude Code"), nameAliasKey("Claude Code"));
    assert.equal(nameAliasKey("Anthropic Claude Code"), "anthropic-claude-code");
  });

  it("merges Claude Code camelCase and spacing variants onto the same key", () => {
    assert.equal(nameAliasKey("ClaudeCode"), nameAliasKey("Claude Code"));
    assert.equal(nameAliasKey("claude code"), nameAliasKey("Claude Code"));
    assert.equal(nameAliasKey("CLAUDE CODE"), "claude-code");
    assert.equal(nameAliasKey("ClaudeCode"), "claude-code");
  });

  it("normalizes GitHub identity and official domain", () => {
    assert.equal(
      githubRepoKey("https://github.com/anthropics/claude-code.git"),
      githubRepoKey("anthropics/claude-code"),
    );
    assert.equal(domainAliasKey("https://www.cursor.com/pricing"), "cursor.com");
    assert.equal(domainAliasKey("https://cursor.com"), domainAliasKey("http://www.cursor.com"));
  });
});
