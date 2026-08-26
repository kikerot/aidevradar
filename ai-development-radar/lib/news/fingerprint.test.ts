import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  findClusterMatch,
  storyFingerprint,
} from "@/lib/news/fingerprint";

describe("fingerprint cluster", () => {
  it("matches same normalized URL", () => {
    const existing = [
      {
        id: "a",
        normalizedUrls: ["https://apple.com/newsroom/mac"],
        primaryUrl: "https://apple.com/newsroom/mac",
        fingerprint: null,
        publishedAt: "2026-08-26T10:00:00Z",
      },
    ];
    const match = findClusterMatch(
      {
        normalizedUrl: "https://www.apple.com/newsroom/mac?utm_source=x",
        publishedAt: "2026-08-26T11:00:00Z",
      },
      existing,
    );
    assert.equal(match?.id, "a");
  });

  it("matches fingerprint within 12h", () => {
    const fp = storyFingerprint("Apple M5 MacBook Pro", "2026-08-26T10:00:00Z");
    assert.ok(fp);
    const existing = [
      {
        id: "b",
        normalizedUrls: ["https://infoq.com/other"],
        fingerprint: fp,
        publishedAt: "2026-08-26T10:00:00Z",
      },
    ];
    const match = findClusterMatch(
      {
        fingerprint: fp,
        normalizedUrl: "https://semi.example/different",
        publishedAt: "2026-08-26T14:00:00Z",
      },
      existing,
    );
    assert.equal(match?.id, "b");
  });

  it("does not merge loose titles without URL/fingerprint window", () => {
    const existing = [
      {
        id: "c",
        normalizedUrls: ["https://a.example/one"],
        fingerprint: storyFingerprint("Completely different A", "2026-08-26T10:00:00Z"),
        publishedAt: "2026-08-26T10:00:00Z",
      },
    ];
    const match = findClusterMatch(
      {
        normalizedUrl: "https://b.example/two",
        fingerprint: storyFingerprint("Totally unrelated B", "2026-08-26T11:00:00Z"),
        publishedAt: "2026-08-26T11:00:00Z",
      },
      existing,
    );
    assert.equal(match, null);
  });
});
