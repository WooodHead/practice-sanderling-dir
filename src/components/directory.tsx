import { useState, useEffect } from "react";
import { Link } from "@tanstack/react-router";
import type { SiteLocale } from "../lib/i18n-prefix-seo";
import {
  items,
  categories,
  findProducts,
  annualCost,
  toggleProduct,
  type Product,
} from "../lib/catalog";
import { labels, categoryLabel } from "../lib/labels";
const storageKey = "practice-sanderling-shortlist";
function useShortlist() {
  const [selected, setSelected] = useState<string[]>([]);
  useEffect(() => {
    try {
      const raw: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
      if (Array.isArray(raw))
        setSelected(
          raw
            .filter(
              (value): value is string =>
                typeof value === "string" &&
                items.some((item) => item.slug === value),
            )
            .slice(0, 3),
        );
    } catch {}
  }, []);
  function change(next: string[]) {
    setSelected(next);
    localStorage.setItem(storageKey, JSON.stringify(next));
  }
  return {
    selected,
    change,
    toggle: (slug: string) => change(toggleProduct(selected, slug)),
  };
}
function money(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}
function productLink(item: Product) {
  return { to: "/$" as const, params: { _splat: `tools/${item.slug}` } };
}
function Rate({ item, locale }: { item: Product; locale: SiteLocale }) {
  return item.verifiedPrice ? (
    <span className="rate">
      {money(item.verifiedPrice.amount)}
      <small>
        {" "}
        {item.verifiedPrice.kind === "firm-tier"
          ? labels(locale).firmMonth
          : labels(locale).seatMonth}
      </small>
    </span>
  ) : (
    <span className="muted">{labels(locale).unreviewed}</span>
  );
}
export function Directory({ locale }: { locale: SiteLocale }) {
  const t = labels(locale),
    [search, setSearch] = useState(""),
    [category, setCategory] = useState(""),
    [seats, setSeats] = useState(5),
    { selected, change, toggle } = useShortlist();
  const results = findProducts(search, category);
  return (
    <main className="content">
      <section className="intro">
        <div>
          <h1>{t.title}</h1>
          <p>{t.intro}</p>
        </div>
      </section>
      <div className="workbench">
        <section className="results">
          <div className="search-row">
            <label className="search">
              <span aria-hidden="true">⌕</span>
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t.search}
                aria-label={t.search}
              />
            </label>
            <span className="result-count">{results.length}</span>
          </div>
          <div className="categories" aria-label={t.category}>
            <button
              className={!category ? "active" : ""}
              onClick={() => setCategory("")}
            >
              {t.all}
            </button>
            {categories.map((value) => (
              <button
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
            <span>{t.compare}</span>
          </div>
          {results.map((item) => (
            <article className="product-row" key={item.slug}>
              <div className="product-name">
                <Link {...productLink(item)}>{item.name}</Link>
                <span>{categoryLabel(item.category, locale)}</span>
              </div>
              <Rate item={item} locale={locale} />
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
          ))}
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
              max="100"
              value={seats}
              onChange={(e) =>
                setSeats(
                  Math.max(1, Math.min(100, Number(e.target.value) || 1)),
                )
              }
            />
          </label>
          {selected.length === 0 ? (
            <p className="muted">{t.choose}</p>
          ) : (
            selected.map((slug) => {
              const item = items.find((row) => row.slug === slug)!;
              const price = annualCost(item, seats);
              return (
                <div className="shortlist-item" key={slug}>
                  <div>
                    <strong>{item.name}</strong>
                    <span>{price === null ? t.quote : money(price)}</span>
                  </div>
                  <button
                    onClick={() => toggle(slug)}
                    aria-label={`${t.remove} ${item.name}`}
                  >
                    ×
                  </button>
                </div>
              );
            })
          )}
          <Link to="/$" params={{ _splat: "compare" }} className="primary">
            {t.compare}
          </Link>
          <button className="clear" onClick={() => change([])}>
            {t.clear}
          </button>
          <p className="note">{t.note}</p>
        </aside>
      </div>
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
  const t = labels(locale),
    { selected, toggle } = useShortlist();
  return (
    <main className="content detail">
      <Link to="/" className="back">
        ← {t.back}
      </Link>
      <section className="detail-top">
        <div>
          <p className="eyebrow">{categoryLabel(item.category, locale)}</p>
          <h1>{item.name}</h1>
          <p>{item.officialTitle}</p>
        </div>
        <a
          className="primary"
          href={item.websiteUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t.visit} ↗
        </a>
      </section>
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
            <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer">
              {item.sourceUrl}
            </a>
          </dd>
        </dl>
        <button
          className="primary"
          disabled={selected.length === 3 && !selected.includes(item.slug)}
          onClick={() => toggle(item.slug)}
        >
          {selected.includes(item.slug) ? t.remove : t.shortlist}
        </button>
        <p className="note">{t.note}</p>
      </div>
    </main>
  );
}
export function Compare({ locale }: { locale: SiteLocale }) {
  const t = labels(locale),
    { selected, toggle } = useShortlist(),
    [seats, setSeats] = useState(5);
  return (
    <main className="content detail">
      <Link to="/" className="back">
        ← {t.back}
      </Link>
      <h1>{t.comparison}</h1>
      <label className="seat-label comparison-seats">
        {t.seats}
        <input
          type="number"
          min="1"
          max="100"
          value={seats}
          onChange={(e) =>
            setSeats(Math.max(1, Math.min(100, Number(e.target.value) || 1)))
          }
        />
      </label>
      <div className="comparison-list">
        {selected.map((slug) => {
          const item = items.find((row) => row.slug === slug)!;
          const price = annualCost(item, seats);
          return (
            <article key={slug}>
              <Link {...productLink(item)}>{item.name}</Link>
              <Rate item={item} locale={locale} />
              <span>
                <small>{t.annual}</small>
                <strong>{price === null ? t.quote : money(price)}</strong>
              </span>
              <button onClick={() => toggle(slug)}>{t.remove}</button>
            </article>
          );
        })}
        {selected.length === 0 && <p>{t.choose}</p>}
      </div>
      <p className="note">{t.note}</p>
    </main>
  );
}
export function Missing() {
  return (
    <main className="content detail">
      <h1>Software not found</h1>
      <Link to="/">Return to directory</Link>
    </main>
  );
}
