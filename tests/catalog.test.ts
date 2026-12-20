import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  items,
  pricedItems,
  estimateCost,
  annualCost,
  findProducts,
  toggleProduct,
  getMedia,
} from "../src/lib/catalog";
import { comparisonPairs, budgetScenarios, guideMetas, publicPaths } from "../src/data/collections";

describe("catalog & cost models", () => {
  it("contains at least 120 verified tools with local previews", () => {
    assert.ok(items.length >= 120, `expected >=120, got ${items.length}`);
    assert.ok(pricedItems.length >= 20, `expected >=20 priced, got ${pricedItems.length}`);
    for (const item of items) {
      assert.ok(item.websiteUrl.startsWith("https://"));
      assert.ok(getMedia(item.slug).preview, `missing preview for ${item.slug}`);
    }
  });

  it("calculates per-seat annual and monthly costs accurately", () => {
    const karbon = items.find((x) => x.slug === "karbon")!;
    assert.equal(annualCost(karbon, 5, 100, "annual"), 59 * 5 * 12);
    assert.equal(annualCost(karbon, 10, 100, "annual"), 59 * 10 * 12);
    const monthly = estimateCost(karbon, 5, 100, "monthly");
    assert.equal(monthly.annualUsd, Math.round(59 * 5 * 1.15 * 12));
  });

  it("captures firm-tier cliff jumps on Aero Workflow", () => {
    const aero = items.find((x) => x.slug === "aero-workflow")!;
    assert.equal(annualCost(aero, 5, 100, "annual"), 108 * 12);
    assert.equal(annualCost(aero, 6, 100, "annual"), 200 * 12);
    assert.equal(annualCost(aero, 25, 100, "annual"), 200 * 12);
    assert.equal(annualCost(aero, 26, 100, "annual"), 295 * 12);
    assert.equal(annualCost(aero, 55, 100, "annual"), null);
  });

  it("captures unlimited-user client-tier jumps on Pixie", () => {
    const pixie = items.find((x) => x.slug === "pixie")!;
    assert.equal(annualCost(pixie, 4, 250, "annual"), 129 * 12);
    assert.equal(annualCost(pixie, 20, 250, "annual"), 129 * 12);
    assert.equal(annualCost(pixie, 8, 251, "annual"), 199 * 12);
    assert.equal(annualCost(pixie, 12, 501, "annual"), 329 * 12);
    assert.equal(annualCost(pixie, 12, 1200, "annual"), null);
  });

  it("handles per-client, per-payment, flat monthly, and open source models", () => {
    const xenett = items.find((x) => x.slug === "xenett")!;
    assert.equal(annualCost(xenett, 5, 40), 40 * 10 * 12);
    const anchor = items.find((x) => x.slug === "anchor")!;
    assert.equal(annualCost(anchor, 5, 50), 50 * 5 * 12);
    const akaunting = items.find((x) => x.slug === "akaunting")!;
    assert.equal(annualCost(akaunting, 1, 50), 24 * 12);
    assert.equal(annualCost(akaunting, 20, 50), 24 * 12);
    const gnucash = items.find((x) => x.slug === "gnucash")!;
    assert.equal(annualCost(gnucash, 5, 50), 0);
  });

  it("filters by query, category, priced-only, and open-source", () => {
    assert.ok(findProducts("karbon", "").some((x) => x.slug === "karbon"));
    assert.equal(findProducts("", "", true).length, pricedItems.length);
    assert.ok(findProducts("", "", false, true).length >= 6);
  });

  it("enforces max 3 shortlist items", () => {
    let s: string[] = [];
    s = toggleProduct(s, "karbon");
    s = toggleProduct(s, "canopy");
    s = toggleProduct(s, "pixie");
    s = toggleProduct(s, "uku");
    assert.equal(s.length, 3);
    s = toggleProduct(s, "canopy");
    assert.equal(s.length, 2);
  });

  it("wires comparisons, budget cliffs, guides, and sitemap paths", () => {
    assert.ok(comparisonPairs.length >= 25);
    assert.ok(budgetScenarios.length >= 20);
    assert.equal(guideMetas.length, 4);
    assert.ok(publicPaths.includes("/pricing"));
    assert.ok(publicPaths.includes("/guides"));
  });
});
