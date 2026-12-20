import { useState, useEffect } from "react";
import { Link } from "@tanstack/react-router";
import type { SiteLocale } from "../lib/i18n-prefix-seo";
import {
  items,
  categories,
  findProducts,
  estimateCost,
  toggleProduct,
  getMedia,
  relatedItems,
  formatUsd,
  billingUnitKey,
  pricedItems,
  type Product,
} from "../lib/catalog";
import {
  labels,
  categoryLabel,
} from "../lib/labels";
import { trackEvent } from "../lib/telemetry";
import type { ComparisonPair, BudgetScenario } from "../data/collections";

const FEATURED_HOME_PAIRS: ComparisonPair[] = [
  { slug: "karbon-vs-financial-cents", a: "karbon", b: "financial-cents", focusEn: "Per-seat workflow depth vs budget team plan", focusZh: "高阶席位协作与平价团队版对比" },
  { slug: "canopy-vs-karbon", a: "canopy", b: "karbon", focusEn: "Modular firm suite vs email-centered workflow", focusZh: "模块化事务所套装与邮件协作流对比" },
  { slug: "pixie-vs-karbon", a: "pixie", b: "karbon", focusEn: "Unlimited-user client tiers vs per-seat billing", focusZh: "不限人数按客户分档与按席位计费对比" },
  { slug: "pixie-vs-aero-workflow", a: "pixie", b: "aero-workflow", focusEn: "Client-count tiers vs staff-seat firm bands", focusZh: "按客户数分档与按员工席位分档对比" },
  { slug: "client-hub-vs-financial-cents", a: "client-hub", b: "financial-cents", focusEn: "Client portal + manager vs lean close tracker", focusZh: "客户门户与轻量月末任务工具对比" },
  { slug: "firm360-vs-canopy", a: "firm360", b: "canopy", focusEn: "Full-practice Standard plan vs Canopy Standard", focusZh: "全能型事务所标准版费用对比" },
];

const storageKey = "practice-sanderling-shortlist";

function useShortlist() {
  const [selected, setSelected] = useState<string[]>([]);
  useEffect(() => {
    try {
      const raw: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
      if (Array.isArray(raw)) {
        setSelected(
          raw
            .filter(
              (value): value is string =>
                typeof value === "string" &&
                items.some((item) => item.slug === value),
            )
            .slice(0, 3),
        );
      }
    } catch {}
  }, []);
  function change(next: string[]) {
    setSelected(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {}
  }
  return {
    selected,
    change,
    toggle: (slug: string) => {
      const adding = !selected.includes(slug);
      change(toggleProduct(selected, slug));
      if (adding) trackEvent("compare_added", slug);
    },
  };
}

function ToolLogo({ item, size = 36 }: { item: Product; size?: number }) {
  const media = getMedia(item.slug);
  if (media.logo) {
    return (
      <img
        className="tool-logo"
        src={media.logo}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        decoding="async"
      />
    );
  }
  const initials = item.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <span
      className="tool-monogram"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

function productLink(item: Product) {
  return { to: "/$" as const, params: { _splat: `tools/${item.slug}` } };
}

function Rate({ item, locale }: { item: Product; locale: SiteLocale }) {
  const t = labels(locale);
  if (!item.verifiedPrice) {
    return <span className="muted">{t.unreviewed}</span>;
  }
  const unitKey = billingUnitKey(item.verifiedPrice) as keyof typeof t;
  return (
    <span className="rate">
      {item.verifiedPrice.kind === "free-oss"
        ? "$0"
        : formatUsd(item.verifiedPrice.amount)}
      <small> {t[unitKey]}</small>
    </span>
  );
}

interface DiscoveredItem {
  slug: string;
  name: string;
  website: string;
  topic: string;
  stars: number;
  sourceUpdatedAt: string;
}

export function Directory({ locale }: { locale: SiteLocale }) {
  const t = labels(locale);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [onlyPriced, setOnlyPriced] = useState(false);
  const [onlyOss, setOnlyOss] = useState(false);
  const [seats, setSeats] = useState(5);
  const [clients, setClients] = useState(120);
  const [cycle, setCycle] = useState<"annual" | "monthly">("annual");
  const [discovered, setDiscovered] = useState<DiscoveredItem[]>([]);
  const { selected, change, toggle } = useShortlist();

  useEffect(() => {
    trackEvent("directory_visit", "home");
    fetch("/api/discovery/items")
      .then((r) => (r.ok ? (r.json() as Promise<{ items?: DiscoveredItem[] }>) : null))
      .then((d) => {
        if (d?.items?.length) setDiscovered(d.items.slice(0, 8));
      })
      .catch(() => {});
  }, []);

  const results = findProducts(search, category, onlyPriced, onlyOss);

  return (
    <main className="content">
      <section className="intro">
        <div>
          <h1>{t.title}</h1>
          <p className="intro-lead">{t.intro}</p>
          <div className="intro-actions">
            <a
              className="primary"
              href={`/api/export/sample?seats=${seats}&clients=${clients}&cycle=${cycle}`}
              onClick={() => trackEvent("sample_download", "home")}
            >
              {t.downloadSample}
            </a>
            <Link to="/$" params={{ _splat: "pricing" }} className="secondary-btn">
              {t.fullWorkbook}
            </Link>
          </div>
        </div>
        <div className="intro-count" aria-hidden="true">
          <strong>{items.length}</strong>
          <span>{t.all}</span>
        </div>
      </section>

      <div className="workbench">
        <section className="results">
          <div className="search-row">
            <label className="search">
              <span aria-hidden="true">⌕</span>
              <input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  if (event.target.value.length === 2) {
                    trackEvent("search_used", "home");
                  }
                }}
                placeholder={t.search}
                aria-label={t.search}
              />
            </label>
            <span className="result-count">{results.length}</span>
          </div>

          <div className="filter-toggles">
            <button
              type="button"
              className={onlyPriced ? "chip active" : "chip"}
              aria-pressed={onlyPriced}
              onClick={() => setOnlyPriced((v) => !v)}
            >
              {t.verifiedOnly} ({pricedItems.length})
            </button>
            <button
              type="button"
              className={onlyOss ? "chip active" : "chip"}
              aria-pressed={onlyOss}
              onClick={() => setOnlyOss((v) => !v)}
            >
              {t.ossOnly}
            </button>
          </div>

          <div className="categories" aria-label={t.category}>
            <button
              type="button"
              className={!category ? "active" : ""}
              onClick={() => setCategory("")}
            >
              {t.all}
            </button>
            {categories.map((value) => (
              <button
                type="button"
                key={value}
                className={category === value ? "active" : ""}
                onClick={() => setCategory(value)}
              >
                {categoryLabel(value, locale)}
              </button>
            ))}
          </div>

          <div className="column-head">
            <span>{t.details}</span>
            <span>{t.plan}</span>
            <span>{t.annual}</span>
            <span>{t.compare}</span>
          </div>

          {results.map((item) => {
            const est = estimateCost(item, seats, clients, cycle);
            return (
              <article className="product-row" key={item.slug}>
                <div className="product-identity">
                  <ToolLogo item={item} size={36} />
                  <div className="product-name">
                    <Link
                      {...productLink(item)}
                      onClick={() => trackEvent("tool_opened", item.slug)}
                    >
                      {item.name}
                    </Link>
                    <span>
                      {categoryLabel(item.category, locale)}
                      {item.openSource ? ` · ${t.freeOss}` : ""}
                    </span>
                  </div>
                </div>
                <div className="row-rate">
                  <Rate item={item} locale={locale} />
                </div>
                <div className="row-annual">
                  {est.annualUsd !== null ? (
                    <strong>{formatUsd(est.annualUsd)}</strong>
                  ) : (
                    <span className="muted">—</span>
                  )}
                </div>
                <input
                  type="checkbox"
                  checked={selected.includes(item.slug)}
                  disabled={
                    selected.length === 3 && !selected.includes(item.slug)
                  }
                  onChange={() => toggle(item.slug)}
                  aria-label={`${t.compare} ${item.name}`}
                />
              </article>
            );
          })}
          {results.length === 0 && <p className="empty">{t.empty}</p>}
        </section>

        <aside className="shortlist">
          <div className="shortlist-heading">
            <h2>{t.shortlist}</h2>
            <span>{selected.length}/3</span>
          </div>

          <label className="seat-label">
            {t.seats}
            <input
              type="number"
              min="1"
              max="500"
              value={seats}
              onChange={(e) => {
                setSeats(Math.max(1, Math.min(500, Number(e.target.value) || 1)));
                trackEvent("budget_changed", "seats");
              }}
            />
          </label>

          <label className="seat-label">
            {t.clients}
            <input
              type="number"
              min="1"
              max="5000"
              value={clients}
              onChange={(e) => {
                setClients(
                  Math.max(1, Math.min(5000, Number(e.target.value) || 1)),
                );
                trackEvent("budget_changed", "clients");
              }}
            />
          </label>

          <div className="cycle-toggle" role="group" aria-label={t.billingCycle}>
            <button
              type="button"
              className={cycle === "annual" ? "active" : ""}
              onClick={() => setCycle("annual")}
            >
              {t.cycleAnnual}
            </button>
            <button
              type="button"
              className={cycle === "monthly" ? "active" : ""}
              onClick={() => setCycle("monthly")}
            >
              {t.cycleMonthly}
            </button>
          </div>

          {selected.length === 0 ? (
            <p className="muted shortlist-empty">{t.choose}</p>
          ) : (
            selected.map((slug) => {
              const item = items.find((row) => row.slug === slug)!;
              const est = estimateCost(item, seats, clients, cycle);
              return (
                <div className="shortlist-item" key={slug}>
                  <div>
                    <strong>{item.name}</strong>
                    <span>
                      {est.annualUsd === null
                        ? t.quote
                        : `${formatUsd(est.annualUsd)} / yr`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggle(slug)}
                    aria-label={`${t.remove} ${item.name}`}
                  >
                    ×
                  </button>
                </div>
              );
            })
          )}

          <Link
            to="/$"
            params={{ _splat: "compare" }}
            className="primary"
            onClick={() => trackEvent("compare_opened", "rail")}
          >
            {t.compare}
          </Link>
          <a
            href={`/api/export/sample?seats=${seats}&clients=${clients}&cycle=${cycle}`}
            className="secondary-btn rail-sample"
            onClick={() => trackEvent("sample_download", "rail")}
          >
            {t.downloadSample}
          </a>
          <button type="button" className="clear" onClick={() => change([])}>
            {t.clear}
          </button>
          <p className="note">{t.note}</p>
        </aside>
      </div>

      <section className="hub-band">
        <div className="hub-head">
          <h2>{t.headToHead}</h2>
          <Link to="/$" params={{ _splat: "compare" }}>
            {t.compare} →
          </Link>
        </div>
        <div className="hub-grid">
          {FEATURED_HOME_PAIRS.map((pair) => {
            const isZh = locale === "zh" || locale === "zh-tw";
            return (
              <Link
                key={pair.slug}
                to="/$"
                params={{ _splat: `compare/${pair.slug}` }}
                className="hub-link"
              >
                <strong>
                  {items.find((x) => x.slug === pair.a)?.name} vs{" "}
                  {items.find((x) => x.slug === pair.b)?.name}
                </strong>
                <span>{isZh ? pair.focusZh : pair.focusEn}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {discovered.length > 0 && (
        <section className="hub-band">
          <div className="hub-head">
            <h2>{t.discoveredHeading}</h2>
            <span className="muted">
              {t.autoIndexed} · {t.unclaimed}
            </span>
          </div>
          <div className="hub-grid">
            {discovered.map((repo) => (
              <div key={repo.slug} className="hub-link discovered-item">
                <a
                  href={repo.website}
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                >
                  <strong>{repo.name}</strong>
                </a>
                <span>{repo.topic}</span>
                <small className="muted">
                  ★ {repo.stars} · {repo.sourceUpdatedAt}
                </small>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="disclaimer-band" aria-label={t.disclaimerTitle}>
        <strong>{t.disclaimerTitle}:</strong> {t.disclaimerBody}
      </section>

      {selected.length > 0 && (
        <div className="mobile-compare">
          <span>
            {selected.length}/3 {t.shortlist}
          </span>
          <Link to="/$" params={{ _splat: "compare" }}>
            {t.compare} →
          </Link>
        </div>
      )}
    </main>
  );
}

export function Detail({
  item,
  locale,
}: {
  item: Product;
  locale: SiteLocale;
}) {
  const t = labels(locale);
  const { selected, toggle } = useShortlist();
  const [seats, setSeats] = useState(5);
  const [clients, setClients] = useState(120);
  const [cycle, setCycle] = useState<"annual" | "monthly">("annual");
  const media = getMedia(item.slug);
  const est = estimateCost(item, seats, clients, cycle);
  const related = relatedItems(item, 6);

  return (
    <main className="content detail">
      <Link to="/" className="back">
        ← {t.back}
      </Link>
      <section className="detail-top">
        <div className="detail-title-group">
          <ToolLogo item={item} size={56} />
          <div>
            <p className="eyebrow">{categoryLabel(item.category, locale)}</p>
            <h1>{item.name}</h1>
            <p className="detail-subtitle">{item.officialTitle}</p>
          </div>
        </div>
        <div className="detail-actions">
          <a
            className="primary"
            href={item.websiteUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {t.visit} ↗
          </a>
          <button
            type="button"
            className="secondary-btn"
            disabled={selected.length === 3 && !selected.includes(item.slug)}
            onClick={() => toggle(item.slug)}
          >
            {selected.includes(item.slug) ? t.remove : t.shortlist}
          </button>
        </div>
      </section>

      <div className="detail-layout">
        <div className="detail-main">
          {media.preview && (
            <figure className="detail-preview">
              <img
                src={media.preview}
                alt={`${item.name} website preview`}
                width={640}
                height={380}
              />
            </figure>
          )}
          <div className="detail-sheet">
            <h2>{t.details}</h2>
            <dl>
              <dt>{t.category}</dt>
              <dd>{categoryLabel(item.category, locale)}</dd>
              <dt>{t.checked}</dt>
              <dd>{item.checkedAt}</dd>
              <dt>{t.plan}</dt>
              <dd>
                <Rate item={item} locale={locale} />
                {item.verifiedPrice && (
                  <small className="price-plan">
                    {item.verifiedPrice.plan} ·{" "}
                    {item.verifiedPrice.annualBilling
                      ? t.annualBilling
                      : t.monthlyBilling}
                  </small>
                )}
              </dd>
              {item.pricingUrl && (
                <>
                  <dt>{t.priceSource}</dt>
                  <dd>
                    <a
                      href={item.pricingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {item.pricingUrl}
                    </a>
                  </dd>
                </>
              )}
              <dt>{t.source}</dt>
              <dd>
                <a
                  href={item.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {item.sourceUrl}
                </a>
              </dd>
            </dl>
            <p className="note">{t.note}</p>
            <div className="claim-row">
              <Link
                to="/$"
                params={{ _splat: "submit" }}
                onClick={() => trackEvent("claim_clicked", item.slug)}
              >
                {t.claimListing} →
              </Link>
            </div>
          </div>
        </div>

        <aside className="shortlist">
          <h2>{t.annual}</h2>
          <label className="seat-label">
            {t.seats}
            <input
              type="number"
              min="1"
              max="500"
              value={seats}
              onChange={(e) =>
                setSeats(Math.max(1, Math.min(500, Number(e.target.value) || 1)))
              }
            />
          </label>
          <label className="seat-label">
            {t.clients}
            <input
              type="number"
              min="1"
              max="5000"
              value={clients}
              onChange={(e) =>
                setClients(
                  Math.max(1, Math.min(5000, Number(e.target.value) || 1)),
                )
              }
            />
          </label>
          <div className="cycle-toggle">
            <button
              type="button"
              className={cycle === "annual" ? "active" : ""}
              onClick={() => setCycle("annual")}
            >
              {t.cycleAnnual}
            </button>
            <button
              type="button"
              className={cycle === "monthly" ? "active" : ""}
              onClick={() => setCycle("monthly")}
            >
              {t.cycleMonthly}
            </button>
          </div>
          <div className="estimate-readout">
            <strong>
              {est.annualUsd === null ? t.quote : `${formatUsd(est.annualUsd)} / yr`}
            </strong>
            <span>{est.planLabel}</span>
            <p className="note">{est.note}</p>
          </div>
          <Link to="/$" params={{ _splat: "pricing" }} className="primary">
            {t.fullWorkbook}
          </Link>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="hub-band">
          <h2>{t.relatedTools}</h2>
          <div className="hub-grid">
            {related.map((r) => (
              <Link key={r.slug} {...productLink(r)} className="hub-link">
                <strong>{r.name}</strong>
                <span>{categoryLabel(r.category, locale)}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

export function Compare({
  locale,
  pair,
  allPairs = FEATURED_HOME_PAIRS,
}: {
  locale: SiteLocale;
  pair?: ComparisonPair;
  allPairs?: ComparisonPair[];
}) {
  const t = labels(locale);
  const { selected, toggle } = useShortlist();
  const [seats, setSeats] = useState(5);
  const [clients, setClients] = useState(120);
  const [cycle, setCycle] = useState<"annual" | "monthly">("annual");
  const activeSlugs = pair ? [pair.a, pair.b] : selected;
  const isZh = locale === "zh" || locale === "zh-tw";

  return (
    <main className="content detail">
      <Link to="/" className="back">
        ← {t.back}
      </Link>
      <h1>
        {pair
          ? `${items.find((x) => x.slug === pair.a)?.name} vs ${items.find((x) => x.slug === pair.b)?.name}`
          : t.comparison}
      </h1>
      {pair && (
        <p className="intro-lead">{isZh ? pair.focusZh : pair.focusEn}</p>
      )}

      <div className="inline-controls">
        <label className="seat-label comparison-seats">
          {t.seats}
          <input
            type="number"
            min="1"
            max="500"
            value={seats}
            onChange={(e) =>
              setSeats(Math.max(1, Math.min(500, Number(e.target.value) || 1)))
            }
          />
        </label>
        <label className="seat-label comparison-seats">
          {t.clients}
          <input
            type="number"
            min="1"
            max="5000"
            value={clients}
            onChange={(e) =>
              setClients(
                Math.max(1, Math.min(5000, Number(e.target.value) || 1)),
              )
            }
          />
        </label>
        <div className="cycle-toggle inline-cycle">
          <button
            type="button"
            className={cycle === "annual" ? "active" : ""}
            onClick={() => setCycle("annual")}
          >
            {t.cycleAnnual}
          </button>
          <button
            type="button"
            className={cycle === "monthly" ? "active" : ""}
            onClick={() => setCycle("monthly")}
          >
            {t.cycleMonthly}
          </button>
        </div>
      </div>

      <div className="comparison-list">
        {activeSlugs.map((slug) => {
          const item = items.find((row) => row.slug === slug);
          if (!item) return null;
          const est = estimateCost(item, seats, clients, cycle);
          return (
            <article key={slug}>
              <div className="product-identity">
                <ToolLogo item={item} size={40} />
                <div>
                  <Link {...productLink(item)}>{item.name}</Link>
                  <small>{categoryLabel(item.category, locale)}</small>
                </div>
              </div>
              <Rate item={item} locale={locale} />
              <span>
                <small>{t.annual}</small>
                <strong>
                  {est.annualUsd === null ? t.quote : formatUsd(est.annualUsd)}
                </strong>
              </span>
              {!pair && (
                <button type="button" onClick={() => toggle(slug)}>
                  {t.remove}
                </button>
              )}
              {pair && (
                <a
                  href={item.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="secondary-btn"
                >
                  {t.visit} ↗
                </a>
              )}
            </article>
          );
        })}
        {activeSlugs.length === 0 && <p>{t.choose}</p>}
      </div>

      <p className="note">{t.note}</p>

      <section className="hub-band">
        <h2>{t.headToHead}</h2>
        <div className="hub-grid">
          {allPairs.map((cp) => (
            <Link
              key={cp.slug}
              to="/$"
              params={{ _splat: `compare/${cp.slug}` }}
              className="hub-link"
            >
              <strong>
                {items.find((x) => x.slug === cp.a)?.name} vs{" "}
                {items.find((x) => x.slug === cp.b)?.name}
              </strong>
              <span>{isZh ? cp.focusZh : cp.focusEn}</span>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}

export function BudgetIndex({
  locale,
  scenario,
  allScenarios = [],
}: {
  locale: SiteLocale;
  scenario?: BudgetScenario;
  allScenarios?: BudgetScenario[];
}) {
  const t = labels(locale);
  const isZh = locale === "zh" || locale === "zh-tw";

  if (scenario) {
    const tool = items.find((x) => x.slug === scenario.toolSlug);
    const before = tool
      ? estimateCost(tool, scenario.seatsBefore, scenario.clientsBefore, "annual")
      : null;
    const after = tool
      ? estimateCost(tool, scenario.seatsAfter, scenario.clientsAfter, "annual")
      : null;
    const delta =
      before?.annualUsd !== null &&
      before?.annualUsd !== undefined &&
      after?.annualUsd !== null &&
      after?.annualUsd !== undefined
        ? after.annualUsd - before.annualUsd
        : null;
    return (
      <main className="content detail">
        <Link to="/$" params={{ _splat: "budget" }} className="back">
          ← {t.budgets}
        </Link>
        <h1>{isZh ? scenario.titleZh : scenario.titleEn}</h1>
        <p className="intro-lead">
          {isZh ? scenario.takeawayZh : scenario.takeawayEn}
        </p>

        <div className="scenario-metrics">
          <div>
            <small>{t.before}</small>
            <strong>
              {before?.annualUsd !== null && before?.annualUsd !== undefined
                ? `${formatUsd(before.annualUsd)} / yr`
                : t.quote}
            </strong>
            <span>
              {scenario.seatsBefore} {t.seats} · {scenario.clientsBefore}{" "}
              {t.clients}
            </span>
          </div>
          <div>
            <small>{t.after}</small>
            <strong>
              {after?.annualUsd !== null && after?.annualUsd !== undefined
                ? `${formatUsd(after.annualUsd)} / yr`
                : t.quote}
            </strong>
            <span>
              {scenario.seatsAfter} {t.seats} · {scenario.clientsAfter}{" "}
              {t.clients}
            </span>
          </div>
          <div>
            <small>{t.annualDelta}</small>
            <strong className={delta && delta > 0 ? "delta-up" : ""}>
              {delta !== null
                ? `${delta >= 0 ? "+" : ""}${formatUsd(delta)}`
                : "—"}
            </strong>
          </div>
        </div>

        {tool && (
          <div className="detail-actions">
            <Link {...productLink(tool)} className="primary">
              {tool.name} →
            </Link>
            <Link to="/$" params={{ _splat: "pricing" }} className="secondary-btn">
              {t.fullWorkbook}
            </Link>
          </div>
        )}
        <p className="note">{t.note}</p>
      </main>
    );
  }

  return (
    <main className="content detail">
      <Link to="/" className="back">
        ← {t.back}
      </Link>
      <h1>{t.cliffScenarios}</h1>
      <p className="intro-lead">{t.note}</p>
      <div className="hub-grid scenarios-grid">
        {allScenarios.map((s) => (
          <Link
            key={s.slug}
            to="/$"
            params={{ _splat: `budget/${s.slug}` }}
            className="hub-link"
          >
            <strong>{isZh ? s.titleZh : s.titleEn}</strong>
            <span>{isZh ? s.takeawayZh : s.takeawayEn}</span>
          </Link>
        ))}
      </div>
    </main>
  );
}

export function Missing() {
  return (
    <main className="content detail">
      <h1>Page not found</h1>
      <p className="intro-lead">
        That software listing or guide URL could not be found.
      </p>
      <Link to="/" className="primary">
        Return to directory
      </Link>
    </main>
  );
}
