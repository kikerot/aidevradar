import { test } from "node:test";
import assert from "node:assert/strict";
import { assertPasswordPolicy, hashPassword, verifyPassword } from "./password";

test("assertPasswordPolicy rejects short passwords", () => {
  assert.ok(assertPasswordPolicy("short"));
  assert.equal(assertPasswordPolicy("long-enough-password"), null);
});

test("hashPassword / verifyPassword round-trip", async () => {
  const hash = await hashPassword("correct-horse-battery");
  assert.notEqual(hash, "correct-horse-battery");
  assert.equal(await verifyPassword("correct-horse-battery", hash), true);
  assert.equal(await verifyPassword("wrong-password-here", hash), false);
});
