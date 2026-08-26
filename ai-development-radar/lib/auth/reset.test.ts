import { test } from "node:test";
import assert from "node:assert/strict";
import {
  generateRawToken,
  hashResetToken,
  isResetExpired,
  resetExpiry,
  RESET_TTL_MS,
} from "./tokens";

test("reset token hash is stable", () => {
  assert.equal(hashResetToken("tok"), hashResetToken("tok"));
  assert.notEqual(hashResetToken("a"), hashResetToken("b"));
});

test("reset expiry is ~1h and isResetExpired gates reuse window", () => {
  const now = Date.UTC(2026, 7, 26, 12, 0, 0);
  const exp = resetExpiry(now);
  assert.equal(exp.getTime(), now + RESET_TTL_MS);
  assert.equal(isResetExpired(exp, now), false);
  assert.equal(isResetExpired(exp, now + RESET_TTL_MS + 1), true);
});

test("raw reset tokens are unique opaque strings", () => {
  const a = generateRawToken();
  const b = generateRawToken();
  assert.notEqual(a, b);
  assert.ok(a.length >= 32);
});
