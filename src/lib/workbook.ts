import { estimateCost, items, pricedItems, type Product } from "./catalog";
import { buildXlsxBytes, type Cell, type Sheet } from "./xlsx";

export function buildProcurementWorkbook(opts: {
  sampleOnly: boolean;
  seats?: number;
  clients?: number;
  billingCycle?: "annual" | "monthly";
}): Uint8Array {
  const seats = Math.max(1, Math.min(500, Math.round(opts.seats ?? 8) || 8));
  const clients = Math.max(1, Math.min(5000, Math.round(opts.clients ?? 150) || 150));
  const cycle = opts.billingCycle ?? "annual";

  const selectedPriced: Product[] = opts.sampleOnly
    ? pricedItems.slice(0, 10)
    : pricedItems;
  const selectedAll: Product[] = opts.sampleOnly
    ? pricedItems.slice(0, 10)
    : items;

  const inputsSheet: Sheet = {
    name: "Inputs",
    widths: [30, 18, 44],
    rows: [
      [{ v: "Parameter", s: 1 }, { v: "Value", s: 1 }, { v: "Notes", s: 1 }],
      [{ v: "Firm staff seats" }, { v: seats, s: 4 }, { v: "Change B2 to recalculate per-seat and firm-tier models." }],
      [{ v: "Active clients" }, { v: clients, s: 4 }, { v: "Change B3 to recalculate client-tier and per-client models." }],
      [{ v: "Monthly uplift factor" }, { v: cycle === "monthly" ? 1.15 : 1, s: 4 }, { v: "1.00 = annual rate, 1.15 = +15% planning uplift for monthly." }],
      [{ v: "Avg payments / client / mo" }, { v: 1, s: 4 }, { v: "Used for per-payment tools like Anchor ($5/tx)." }],
      [{ v: "Edition" }, { v: opts.sampleOnly ? "Free Sample (10 tools)" : `Full Pro (${items.length} tools)` }, { v: "Generated from verified public vendor pages checked 2026-12-20." }],
      [{ v: "Disclaimer" }, { v: "Budget estimate only" }, { v: "USD estimates exclude add-ons and taxes. Written vendor quotes govern." }],
    ],
  };

  const tcoRows: Cell[][] = [
    [
      { v: "Tool", s: 1 },
      { v: "Category", s: 1 },
      { v: "Billing Model", s: 1 },
      { v: "Published Plan", s: 1 },
      { v: "Base Rate (USD)", s: 1 },
      { v: "Est. Monthly (USD)", s: 1 },
      { v: "Est. Annual (USD)", s: 1 },
      { v: "Price Notes", s: 1 },
    ],
  ];

  selectedPriced.forEach((item, idx) => {
    const r = idx + 2;
    const rate = item.verifiedPrice!;
    const est = estimateCost(item, seats, clients, cycle);
    let monthlyFormula = `${rate.amount}`;
    if (rate.kind === "free-oss") {
      monthlyFormula = "0";
    } else if (rate.kind === "per-seat") {
      monthlyFormula = rate.annualBilling
        ? `E${r}*Inputs!$B$2*Inputs!$B$4`
        : `E${r}*Inputs!$B$2`;
    } else if (rate.kind === "firm-tier") {
      const t1 = rate.tiers[0];
      const t2 = rate.tiers[1];
      const t3 = rate.tiers[2];
      monthlyFormula = `IF(Inputs!$B$2<=${t1.maxSeats},${t1.monthly},IF(Inputs!$B$2<=${t2.maxSeats},${t2.monthly},IF(Inputs!$B$2<=${t3.maxSeats},${t3.monthly},"Quote")))`;
      if (rate.annualBilling) {
        monthlyFormula = `IF(ISNUMBER(${monthlyFormula}),${monthlyFormula}*Inputs!$B$4,"Quote")`;
      }
    } else if (rate.kind === "client-tier") {
      const t1 = rate.tiers[0];
      const t2 = rate.tiers[1];
      const t3 = rate.tiers[2];
      monthlyFormula = `IF(Inputs!$B$3<=${t1.maxClients},${t1.monthly},IF(Inputs!$B$3<=${t2.maxClients},${t2.monthly},IF(Inputs!$B$3<=${t3.maxClients},${t3.monthly},"Quote")))`;
    } else if (rate.kind === "per-client") {
      monthlyFormula = `E${r}*Inputs!$B$3`;
    } else if (rate.kind === "per-payment") {
      monthlyFormula = `E${r}*Inputs!$B$3*Inputs!$B$5`;
    } else if (rate.annualBilling) {
      monthlyFormula = `E${r}*Inputs!$B$4`;
    }
    const annualFormula = `IF(ISNUMBER(F${r}),F${r}*12,"Quote")`;
    tcoRows.push([
      { v: item.name },
      { v: item.category },
      { v: rate.kind },
      { v: rate.plan },
      { v: rate.amount, s: 2 },
      { f: monthlyFormula, v: est.monthlyUsd ?? "Quote", s: 2 },
      { f: annualFormula, v: est.annualUsd ?? "Quote", s: 3 },
      { v: est.note },
    ]);
  });

  const lastTco = tcoRows.length;
  tcoRows.push([
    { v: "Lowest Quoted Annual", s: 4 },
    { v: "" },
    { v: "" },
    { v: "" },
    { v: "" },
    { v: "" },
    { f: `MIN(G2:G${lastTco})`, v: 0, s: 3 },
    { v: "Lowest numeric annual cost in this sheet." },
  ]);

  const tcoSheet: Sheet = {
    name: "Firm TCO Model",
    widths: [24, 22, 16, 28, 16, 18, 18, 44],
    rows: tcoRows,
  };

  const allRows: Cell[][] = [
    [
      { v: "Name", s: 1 },
      { v: "Category", s: 1 },
      { v: "Open Source", s: 1 },
      { v: "Pricing Status", s: 1 },
      { v: "Website", s: 1 },
      { v: "Checked", s: 1 },
      { v: "Official Summary", s: 1 },
    ],
    ...selectedAll.map((item) => [
      { v: item.name },
      { v: item.category },
      { v: item.openSource ? "Yes" : "No" },
      { v: item.verifiedPrice ? `Verified ($${item.verifiedPrice.amount})` : "Quote required" },
      { v: item.websiteUrl },
      { v: item.checkedAt },
      { v: item.officialTitle },
    ]),
  ];

  const allSheet: Sheet = {
    name: opts.sampleOnly ? "Sample Tools (10)" : `All ${items.length} Tools`,
    widths: [24, 22, 12, 18, 36, 13, 48],
    rows: allRows,
  };

  const scorecardRows: Cell[][] = [
    [
      { v: "Criterion", s: 1 },
      { v: "Weight", s: 1 },
      { v: "Vendor A (1-5)", s: 1 },
      { v: "Vendor B (1-5)", s: 1 },
      { v: "Vendor C (1-5)", s: 1 },
      { v: "Evidence to Verify in Pilot", s: 1 },
    ],
    [{ v: "General ledger sync" }, { v: 20 }, { v: 0 }, { v: 0 }, { v: 0 }, { v: "Test live two-way sync with QuickBooks Online / Xero sandbox" }],
    [{ v: "Client portal adoption" }, { v: 20 }, { v: 0 }, { v: 0 }, { v: 0 }, { v: "Passwordless upload test with 3 real client scenarios" }],
    [{ v: "Recurring close workflows" }, { v: 15 }, { v: 0 }, { v: 0 }, { v: 0 }, { v: "Auto-rollover monthly checklists and reviewer sign-offs" }],
    [{ v: "Data export & exit rights" }, { v: 15 }, { v: 0 }, { v: 0 }, { v: 0 }, { v: "Full CSV/PDF export of documents, tasks, and notes" }],
    [{ v: "Access controls & audit log" }, { v: 15 }, { v: 0 }, { v: 0 }, { v: 0 }, { v: "MFA enforcement, role permissions, SOC 2 report if required" }],
    [{ v: "Total 2-year renewal cost" }, { v: 15 }, { v: 0 }, { v: 0 }, { v: 0 }, { v: "Check annual renewal cap, add-on fees, and seat ramp clause" }],
    [
      { v: "Weighted Score (max 500)", s: 4 },
      { f: "SUM(B2:B7)", v: 100, s: 4 },
      { f: "SUMPRODUCT(B2:B7,C2:C7)", v: 0, s: 4 },
      { f: "SUMPRODUCT(B2:B7,D2:D7)", v: 0, s: 4 },
      { f: "SUMPRODUCT(B2:B7,E2:E7)", v: 0, s: 4 },
      { v: "Score 1=poor to 5=excellent during 30-day pilot." },
    ],
  ];

  const scorecardSheet: Sheet = {
    name: "RFP Scorecard",
    widths: [28, 10, 14, 14, 14, 48],
    rows: scorecardRows,
  };

  const sourceSheet: Sheet = {
    name: "Price Sources",
    widths: [24, 28, 48, 14],
    rows: [
      [{ v: "Tool", s: 1 }, { v: "Plan", s: 1 }, { v: "Official Pricing URL", s: 1 }, { v: "Verified Date", s: 1 }],
      ...selectedPriced.map((item) => [
        { v: item.name },
        { v: item.verifiedPrice!.plan },
        { v: item.verifiedPrice!.sourceUrl },
        { v: item.checkedAt },
      ]),
    ],
  };

  return buildXlsxBytes([inputsSheet, tcoSheet, allSheet, scorecardSheet, sourceSheet]);
}
