import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { verificationStatus } from "@/lib/tools/verification";

const NOW = new Date("2026-08-25T12:00:00.000Z");

function daysAgo(days: number): Date {
  return new Date(NOW.getTime() - days * 86_400_000);
}

describe("verification windows", () => {
  it("maps 7 / 21 day thresholds from a single clock", () => {
    assert.equal(
      verificationStatus({ verifiedAt: daysAgo(0), now: NOW }),
      "VERIFIED",
    );
    assert.equal(
      verificationStatus({ verifiedAt: daysAgo(7), now: NOW }),
      "VERIFIED",
    );
    assert.equal(
      verificationStatus({ verifiedAt: daysAgo(8), now: NOW }),
      "RECENTLY_VERIFIED",
    );
    assert.equal(
      verificationStatus({ verifiedAt: daysAgo(21), now: NOW }),
      "RECENTLY_VERIFIED",
    );
    assert.equal(
      verificationStatus({ verifiedAt: daysAgo(22), now: NOW }),
      "STALE",
    );
  });

  it("is unverified when never verified and source-unavailable on fetch failure", () => {
    assert.equal(verificationStatus({ verifiedAt: null, now: NOW }), "UNVERIFIED");
    assert.equal(
      verificationStatus({
        verifiedAt: daysAgo(1),
        lastCheckFailed: true,
        now: NOW,
      }),
      "SOURCE_UNAVAILABLE",
    );
  });
});
