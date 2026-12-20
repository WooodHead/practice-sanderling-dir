import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { unzipSync, strFromU8 } from "fflate";
import { buildProcurementWorkbook } from "../src/lib/workbook";
import { items } from "../src/lib/catalog";

describe("Excel procurement workbook", () => {
  it("builds a valid 5-sheet sample workbook with live formulas", () => {
    const bytes = buildProcurementWorkbook({ sampleOnly: true, seats: 6, clients: 260, billingCycle: "annual" });
    assert.ok(bytes.byteLength > 2000);
    const files = unzipSync(bytes);
    for (const sheet of [1, 2, 3, 4, 5]) {
      assert.ok(files[`xl/worksheets/sheet${sheet}.xml`], `missing sheet${sheet}`);
    }
    const wbXml = strFromU8(files["xl/workbook.xml"]);
    assert.match(wbXml, /Inputs/);
    assert.match(wbXml, /Firm TCO Model/);
    assert.match(wbXml, /RFP Scorecard/);
    assert.match(wbXml, /Price Sources/);
    const tcoXml = strFromU8(files["xl/worksheets/sheet2.xml"]);
    assert.match(tcoXml, /<f>.*Inputs!\$B\$2.*<\/f>/);
    const scoreXml = strFromU8(files["xl/worksheets/sheet4.xml"]);
    assert.match(scoreXml, /SUMPRODUCT/);
  });

  it("includes every catalog tool in the full Pro workbook", () => {
    const bytes = buildProcurementWorkbook({ sampleOnly: false, seats: 10, clients: 150 });
    const files = unzipSync(bytes);
    const allXml = strFromU8(files["xl/worksheets/sheet3.xml"]);
    for (const item of items) {
      assert.ok(allXml.includes(item.websiteUrl), `missing ${item.slug}`);
    }
  });
});
