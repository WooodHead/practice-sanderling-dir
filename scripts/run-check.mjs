import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const mode = process.argv[2] || "verify";
const runner = fileURLToPath(
  new URL("../../directory-sites-docs/shared/site-verify-runner.mjs", import.meta.url),
);
const pw = fileURLToPath(new URL("../node_modules/playwright-core", import.meta.url));
const origin = process.env.SITE_ORIGIN || "https://practicesanderling.windseed.app";

const opts =
  mode === "integration"
    ? [
        "--search-term",
        "Karbon",
        "--card-selector",
        "article.product-row",
        "--compare-btn",
        "Compare",
        "--compare-bar",
        "Compare",
        "--extra-route",
        "/tools/karbon",
        "--notfound-link",
        "Return to directory",
        "--playwright-path",
        pw,
      ]
    : [
        "--product-id",
        "practice-sanderling-dir",
        "--brand",
        "PracticeSanderling",
        "--routes",
        "/,/zh,/ja,/de,/compare,/compare/karbon-vs-financial-cents,/budget,/budget/aero-workflow-5-to-6-seats,/guides,/guides/accounting-practice-management-pricing-2026,/pricing,/export,/submit,/account,/privacy,/terms,/refund,/media-credits,/tools/karbon,/tools/pixie,/tools/aero-workflow,/tools/akaunting",
      ];

const result = spawnSync(
  process.execPath,
  [runner, mode, "--origin", origin, ...opts, ...process.argv.slice(3)],
  { stdio: "inherit" },
);
process.exit(result.status ?? 1);
