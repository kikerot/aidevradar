import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseTools } from "@/lib/radar/tool-map";

const base = {
  name: "Cursor",
  slug: "cursor",
  kind: "PRICE_DROP",
};

describe("parseTools daily JSON", () => {
  it("keeps required name, slug and closed kind, copying numeric facts when present", () => {
    const rows = parseTools([
      {
        ...base,
        previous_price: 20,
        new_price: 16,
        percentage_change: -20,
        cheapest_paid_price: 16,
        cheapest_paid_currency: "USD",
      },
    ]);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].name, "Cursor");
    assert.equal(rows[0].slug, "cursor");
    assert.equal(rows[0].kind, "PRICE_DROP");
    assert.equal(rows[0].type, "tool");
    assert.equal(rows[0].previous_price, 20);
    assert.equal(rows[0].new_price, 16);
    assert.equal(rows[0].percentage_change, -20);
    assert.equal(rows[0].cheapest_paid_price, 16);
  });

  it("drops rows without name, slug or a valid kind", () => {
    const rows = parseTools([
      { slug: "cursor", kind: "NEW_TOOL" },
      { name: "Cursor", kind: "NEW_TOOL" },
      { name: "Cursor", slug: "cursor", kind: "HYPE_TOOL" },
      { name: "Cursor", slug: "cursor", kind: "BREAKOUT_TOOL" },
    ]);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].kind, "BREAKOUT_TOOL");
  });

  it("caps at 5 and does not pad a short list", () => {
    const many = Array.from({ length: 7 }, (_, i) => ({
      name: `Tool ${i}`,
      slug: `tool-${i}`,
      kind: "NEW_TOOL",
    }));
    assert.equal(parseTools(many).length, 5);
    assert.equal(parseTools([base, { ...base, name: "Cline", slug: "cline", kind: "MAJOR_UPDATE" }]).length, 2);
    assert.deepEqual(parseTools([]), []);
    assert.deepEqual(parseTools(null), []);
  });

  it("does not invent numeric prices when the JSON omits them", () => {
    const [row] = parseTools([{ name: "Aider", slug: "aider", kind: "MAJOR_UPDATE" }]);
    assert.equal(row.previous_price, null);
    assert.equal(row.new_price, null);
    assert.equal(row.percentage_change, null);
    assert.equal(row.cheapest_paid_price, null);
  });
});
