import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DIRECTORY_SORTS,
  directoryImpliesNoindex,
  parseDirectoryQuery,
} from "@/lib/tools/directory-query";

describe("directory sort keys", () => {
  it("keeps listing sort keys as a closed set", () => {
    assert.deepEqual([...DIRECTORY_SORTS], ["radar", "trending", "updated", "price", "newest"]);
    for (const sort of DIRECTORY_SORTS) {
      assert.equal(parseDirectoryQuery({ sort }).sort, sort);
    }
  });

  it("falls back to radar for unknown or empty sort", () => {
    assert.equal(parseDirectoryQuery({ sort: "popularity" }).sort, "radar");
    assert.equal(parseDirectoryQuery({}).sort, "radar");
    assert.equal(parseDirectoryQuery(new URLSearchParams("sort=")).sort, "radar");
  });
});

describe("directory noindex", () => {
  it("indexes the default directory and noindexes any non-default param", () => {
    assert.equal(directoryImpliesNoindex(parseDirectoryQuery({})), false);
    assert.equal(directoryImpliesNoindex(parseDirectoryQuery({ pricing: "free" })), true);
    assert.equal(directoryImpliesNoindex(parseDirectoryQuery({ category: "coding-agent" })), true);
    assert.equal(directoryImpliesNoindex(parseDirectoryQuery({ status: "try" })), true);
    assert.equal(directoryImpliesNoindex(parseDirectoryQuery({ open_source: "1" })), true);
    assert.equal(directoryImpliesNoindex(parseDirectoryQuery({ self_hosted: "1" })), true);
    assert.equal(directoryImpliesNoindex(parseDirectoryQuery({ provider: "cursor.com" })), true);
    assert.equal(directoryImpliesNoindex(parseDirectoryQuery({ q: "claude" })), true);
    assert.equal(directoryImpliesNoindex(parseDirectoryQuery({ sort: "price" })), true);
    assert.equal(directoryImpliesNoindex(parseDirectoryQuery({ page: "2" })), true);
  });

  it("does not invent a page index from garbage", () => {
    assert.equal(parseDirectoryQuery({ page: "0" }).page, 1);
    assert.equal(parseDirectoryQuery({ page: "-3" }).page, 1);
    assert.equal(parseDirectoryQuery({ page: "nope" }).page, 1);
  });
});
