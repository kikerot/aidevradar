import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseFreeLimit } from "@/lib/tools/free-limit";

describe("free-limit parser", () => {
  it("parses numeric limits with unit and period", () => {
    assert.deepEqual(parseFreeLimit("5 projects"), {
      value: 5,
      unit: "projects",
      period: null,
      text: "5 projects",
    });
    assert.deepEqual(parseFreeLimit("500 requests / month"), {
      value: 500,
      unit: "requests",
      period: "month",
      text: "500 requests / month",
    });
    assert.deepEqual(parseFreeLimit("2,500 completions per day"), {
      value: 2500,
      unit: "completions",
      period: "day",
      text: "2,500 completions per day",
    });
  });

  it("does not invent a number for qualitative official wording", () => {
    const limited = parseFreeLimit("Limited Agent requests");
    assert.equal(limited.value, null);
    assert.equal(limited.unit, null);
    assert.equal(limited.period, null);
    assert.equal(limited.text, "Limited Agent requests");

    assert.equal(parseFreeLimit("unlimited requests").value, null);
    assert.equal(parseFreeLimit("Fair use").value, null);
  });
});
