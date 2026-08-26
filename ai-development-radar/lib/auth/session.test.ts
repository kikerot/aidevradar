import { test } from "node:test";
import assert from "node:assert/strict";
import {
  generateRawToken,
  hashToken,
  hashResetToken,
  sessionExpiry,
  resetExpiry,
  isResetExpired,
  SESSION_TTL_REMEMBER_MS,
  SESSION_TTL_SHORT_MS,
} from "./tokens";

test("hashToken is stable and differs with input", () => {
  assert.equal(hashToken("abc"), hashToken("abc"));
  assert.notEqual(hashToken("abc"), hashToken("xyz"));
  assert.equal(hashToken("abc").length, 64);
});

test("hashResetToken differs from session hash", () => {
  assert.notEqual(hashResetToken("abc"), hashToken("abc"));
});

test("generateRawToken produces unique opaque values", () => {
  assert.notEqual(generateRawToken(), generateRawToken());
});

test("sessionExpiry uses short vs remember TTL", () => {
  const now = Date.UTC(2026, 0, 1);
  assert.equal(sessionExpiry(false, now).getTime(), now + SESSION_TTL_SHORT_MS);
  assert.equal(sessionExpiry(true, now).getTime(), now + SESSION_TTL_REMEMBER_MS);
});

test("isResetExpired respects expiry", () => {
  const now = Date.UTC(2026, 5, 1);
  assert.equal(isResetExpired(new Date(now + 60_000), now), false);
  assert.equal(isResetExpired(new Date(now - 1), now), true);
  assert.ok(resetExpiry(now).getTime() > now);
});
