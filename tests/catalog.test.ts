import { test } from "node:test";
import assert from "node:assert/strict";
import {
  items,
  findProducts,
  annualCost,
  toggleProduct,
} from "../src/lib/catalog";
test("catalog source data has unique products and recorded website checks", () => {
  assert.equal(new Set(items.map((item) => item.slug)).size, items.length);
  for (const item of items) {
    assert.ok(item.websiteUrl.startsWith("https://"));
    assert.equal(item.checkedAt, "2026-12-20");
  }
});
test("search and category filter compose", () => {
  assert.equal(findProducts("Karbon", "Practice management")[0].name, "Karbon");
  assert.equal(findProducts("Karbon", "Bookkeeping").length, 0);
});
test("annual cost uses seats and twelve months; missing price stays unknown", () => {
  assert.equal(
    annualCost(
      items.find((item) => item.slug === "canopy")!,
      5,
    ),
    4440,
  );
  assert.equal(
    annualCost(
      items.find((item) => item.verifiedPrice === null)!,
      5,
    ),
    null,
  );
  assert.equal(annualCost(items[0], 0), null);
});
test("shortlist permits three products and removes a selected one", () => {
  const a = items.slice(0, 3).map((item) => item.slug);
  assert.deepEqual(toggleProduct(a, items[3].slug), a);
  assert.deepEqual(toggleProduct(a, a[0]), a.slice(1));
});
test("firm-based tiers use the selected seat band", () => {
  const aero = items.find((item) => item.slug === "aero-workflow")!;
  assert.equal(annualCost(aero, 5), 1296);
  assert.equal(annualCost(aero, 6), 2400);
  assert.equal(annualCost(aero, 36), 3540);
  assert.equal(annualCost(aero, 51), null);
});
