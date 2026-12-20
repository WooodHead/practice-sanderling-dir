import { lazy, Suspense } from "react";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { items } from "../lib/catalog";
import { loadGuide } from "../lib/guides";
import { buildMultilingualSeoHead } from "../lib/i18n-prefix-seo";
import { labels, loadLabels, registerLabels } from "../lib/labels";
import type { MediaCreditRow } from "../components/pages";
import type { ComparisonPair, BudgetScenario } from "../data/collections";

const Detail = lazy(() =>
  import("../components/directory").then((m) => ({ default: m.Detail })),
);
const Compare = lazy(() =>
  import("../components/directory").then((m) => ({ default: m.Compare })),
);
const BudgetIndex = lazy(() =>
  import("../components/directory").then((m) => ({ default: m.BudgetIndex })),
);
const GuidesIndex = lazy(() =>
  import("../components/pages").then((m) => ({ default: m.GuidesIndex })),
);
const GuideReader = lazy(() =>
  import("../components/pages").then((m) => ({ default: m.GuideReader })),
);
const PricingPage = lazy(() =>
  import("../components/pages").then((m) => ({ default: m.PricingPage })),
);
const SubmitPage = lazy(() =>
  import("../components/pages").then((m) => ({ default: m.SubmitPage })),
);
const AccountPage = lazy(() =>
  import("../components/pages").then((m) => ({ default: m.AccountPage })),
);
const PolicyPage = lazy(() =>
  import("../components/pages").then((m) => ({ default: m.PolicyPage })),
);

const PROD_ORIGIN = "https://practicesanderling.windseed.app";
const STATIC_PAGES = new Set([
  "compare",
  "budget",
  "guides",
  "pricing",
  "export",
  "submit",
  "account",
  "privacy",
  "terms",
  "refund",
  "media-credits",
]);

export const Route = createFileRoute("/$")({
  loader: async ({ params, context }) => {
    const path = (params._splat ?? "").replace(/\/+$/, "");
    const locale = context.getLocale();
    const isCompare = path === "compare" || path.startsWith("compare/");
    const isBudget = path === "budget" || path.startsWith("budget/");
    const isGuide = path.startsWith("guides/");

    let item = undefined;
    let pair: ComparisonPair | undefined = undefined;
    let scenario: BudgetScenario | undefined = undefined;
    let allPairs: ComparisonPair[] = [];
    let allScenarios: BudgetScenario[] = [];
    let guide = null;

    if (path.startsWith("tools/")) {
      item = items.find((row) => row.slug === path.slice(6));
      if (!item) throw notFound({ routeId: "/$" });
    } else if (isCompare || isBudget || isGuide) {
      const cols = await import("../data/collections");
      if (isCompare) {
        allPairs = cols.comparisonPairs;
        if (path.startsWith("compare/")) {
          pair = cols.comparisonPairs.find((row) => row.slug === path.slice(8));
          if (!pair) throw notFound({ routeId: "/$" });
        }
      } else if (isBudget) {
        allScenarios = cols.budgetScenarios;
        if (path.startsWith("budget/")) {
          scenario = cols.budgetScenarios.find((row) => row.slug === path.slice(7));
          if (!scenario) throw notFound({ routeId: "/$" });
        }
      } else if (isGuide) {
        const gSlug = path.slice(7);
        if (!cols.guideMetas.some((g) => g.slug === gSlug)) {
          throw notFound({ routeId: "/$" });
        }
        guide = await loadGuide(gSlug, locale);
        if (!guide) throw notFound({ routeId: "/$" });
      }
    } else if (!STATIC_PAGES.has(path)) {
      throw notFound({ routeId: "/$" });
    }

    const labelData = await loadLabels(locale);
    const t = labels(locale);
    const credits: MediaCreditRow[] =
      path === "media-credits"
        ? ((await import("../data/media-credits.json")).default as MediaCreditRow[])
        : [];

    const isZh = locale === "zh" || locale === "zh-tw";
    const title = item
      ? `${item.name} Pricing & Review | PracticeSanderling`
      : pair
        ? `${items.find((x) => x.slug === pair.a)?.name} vs ${items.find((x) => x.slug === pair.b)?.name} | PracticeSanderling`
        : scenario
          ? `${isZh ? scenario.titleZh : scenario.titleEn} | PracticeSanderling`
          : guide
            ? `${guide.title} | PracticeSanderling`
            : `${path.replace(/-/g, " ")} | PracticeSanderling`;

    const description = item
      ? item.officialTitle
      : pair
        ? isZh
          ? pair.focusZh
          : pair.focusEn
        : scenario
          ? isZh
            ? scenario.takeawayZh
            : scenario.takeawayEn
          : guide
            ? guide.summary
            : t.intro;

    return {
      path,
      item,
      pair,
      scenario,
      guide,
      credits,
      allPairs,
      allScenarios,
      title,
      description,
      ogType: (guide ? "article" : "website") as "article" | "website",
      ...labelData,
    };
  },
  head: ({ loaderData }) =>
    buildMultilingualSeoHead({
      origin: PROD_ORIGIN,
      pathname: `/${loaderData?.path ?? ""}`,
      locale: loaderData?.locale ?? "en",
      title: loaderData?.title ?? "PracticeSanderling",
      description:
        loaderData?.description ??
        "Compare accounting and bookkeeping practice software.",
      ogType: loaderData?.ogType ?? "website",
    }),
  component: CatchAllPage,
});

function CatchAllPage() {
  const data = Route.useLoaderData();
  registerLabels(data);
  const {
    path,
    item,
    pair,
    scenario,
    guide,
    credits,
    allPairs,
    allScenarios,
    locale,
  } = data;
  let content = null;
  if (path === "compare") content = <Compare locale={locale} allPairs={allPairs} />;
  else if (pair) content = <Compare locale={locale} pair={pair} allPairs={allPairs} />;
  else if (path === "budget")
    content = <BudgetIndex locale={locale} allScenarios={allScenarios} />;
  else if (scenario)
    content = (
      <BudgetIndex locale={locale} scenario={scenario} allScenarios={allScenarios} />
    );
  else if (path === "guides") content = <GuidesIndex locale={locale} />;
  else if (guide) content = <GuideReader guide={guide} locale={locale} />;
  else if (path === "pricing" || path === "export")
    content = <PricingPage locale={locale} />;
  else if (path === "submit") content = <SubmitPage locale={locale} />;
  else if (path === "account") content = <AccountPage locale={locale} />;
  else if (
    path === "privacy" ||
    path === "terms" ||
    path === "refund" ||
    path === "media-credits"
  ) {
    content = <PolicyPage kind={path} locale={locale} credits={credits} />;
  } else if (item) {
    content = <Detail item={item} locale={locale} />;
  }
  return (
    <Suspense
      fallback={
        <main className="content detail">
          <p className="muted">Loading…</p>
        </main>
      }
    >
      {content}
    </Suspense>
  );
}
