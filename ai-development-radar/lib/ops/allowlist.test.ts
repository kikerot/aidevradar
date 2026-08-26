import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isOpsOperatorEmail, parseOpsOperatorEmails } from "@/lib/ops/allowlist";

describe("ops allowlist", () => {
  it("parses comma-separated emails case-insensitively", () => {
    assert.deepEqual(parseOpsOperatorEmails(" Ada@X.com , bob@y.org "), [
      "ada@x.com",
      "bob@y.org",
    ]);
  });

  it("drops empty and non-email tokens", () => {
    assert.deepEqual(parseOpsOperatorEmails(" , nope, ok@ok.com"), ["ok@ok.com"]);
  });

  it("matches allowlisted emails only", () => {
    const list = "ops@aidevradar.com";
    assert.equal(isOpsOperatorEmail("OPS@aidevradar.com", list), true);
    assert.equal(isOpsOperatorEmail("other@aidevradar.com", list), false);
    assert.equal(isOpsOperatorEmail(null, list), false);
    assert.equal(isOpsOperatorEmail("ops@aidevradar.com", ""), false);
  });
});
