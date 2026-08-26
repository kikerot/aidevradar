import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  hostMatchesSourceDomain,
  isBlockedFetchHost,
  isSafeFetchUrl,
} from "@/lib/news/ssrf";

describe("ssrf guards", () => {
  it("rejects localhost and RFC1918", () => {
    assert.equal(isSafeFetchUrl("http://localhost/x"), false);
    assert.equal(isSafeFetchUrl("http://127.0.0.1/x"), false);
    assert.equal(isSafeFetchUrl("http://192.168.1.1/x"), false);
    assert.equal(isSafeFetchUrl("http://10.0.0.5/x"), false);
    assert.equal(isBlockedFetchHost("169.254.169.254"), true);
  });

  it("allows public https and domain match", () => {
    assert.equal(isSafeFetchUrl("https://developer.apple.com/news/"), true);
    assert.equal(
      hostMatchesSourceDomain("https://developer.apple.com/a", "apple.com"),
      true,
    );
    assert.equal(
      hostMatchesSourceDomain("https://evil.com/a", "apple.com"),
      false,
    );
  });
});
