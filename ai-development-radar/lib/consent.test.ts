import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CONSENT_STORAGE_KEY,
  createConsent,
  parseConsent,
  serializeConsent,
} from "@/lib/consent";

describe("consent", () => {
  it("uses a versioned storage key", () => {
    assert.equal(CONSENT_STORAGE_KEY, "aidevradar-consent:v1");
  });

  it("creates preferences with analytics flag", () => {
    const prefs = createConsent(true, "2026-08-26T00:00:00.000Z");
    assert.deepEqual(prefs, {
      analytics: true,
      updatedAt: "2026-08-26T00:00:00.000Z",
    });
  });

  it("round-trips serialize/parse", () => {
    const prefs = createConsent(false, "2026-08-26T12:00:00.000Z");
    assert.deepEqual(parseConsent(serializeConsent(prefs)), prefs);
  });

  it("returns null for invalid payloads", () => {
    assert.equal(parseConsent(null), null);
    assert.equal(parseConsent(""), null);
    assert.equal(parseConsent("{"), null);
    assert.equal(parseConsent(JSON.stringify({ analytics: "yes" })), null);
    assert.equal(parseConsent(JSON.stringify({})), null);
  });

  it("fills missing updatedAt with epoch", () => {
    const parsed = parseConsent(JSON.stringify({ analytics: true }));
    assert.equal(parsed?.analytics, true);
    assert.equal(parsed?.updatedAt, new Date(0).toISOString());
  });
});
