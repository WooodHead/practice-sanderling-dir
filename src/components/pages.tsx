import { useState, useEffect, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import type { SiteLocale } from "../lib/i18n-prefix-seo";
import { labels } from "../lib/labels";
import { guideMetas } from "../data/collections";
import { items, pricedItems } from "../lib/catalog";
import type { GuideDoc } from "../lib/guides";
import { usePracticeAccount } from "../lib/account";
import { trackEvent } from "../lib/telemetry";

// 与主站目录对齐的常规定价及折后价（Pro: WELCOME25 减 25%；Featured: FOUNDER30 减 30%）
const PRODUCT_ID = "practice-sanderling-dir";
const PRO_REGULAR_USD = 12;
const PRO_SALE_USD = 9;
const FEATURED_REGULAR_USD = 29;
const FEATURED_SALE_USD = 20.3;
const fmtUsd = (n: number) => (Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`);
const ALL_ACCESS_URL = `https://windseed.app/pricing?from=${PRODUCT_ID}`;

export interface MediaCreditRow {
  slug: string;
  name: string;
  websiteUrl: string;
  checkedAt: string;
}

export function GuidesIndex({ locale }: { locale: SiteLocale }) {
  const t = labels(locale);
  const isZh = locale === "zh" || locale === "zh-tw";
  return (
    <main className="content detail">
      <Link to="/" className="back">
        ← {t.back}
      </Link>
      <h1>{t.procurementGuides}</h1>
      <p className="intro-lead">{t.disclaimerBody}</p>
      <div className="guide-list">
        {guideMetas.map((g) => (
          <article key={g.slug} className="guide-row">
            <div>
              <p className="eyebrow">
                {g.updatedAt} · {g.readMinutes} min
              </p>
              <h2>
                <Link to="/$" params={{ _splat: `guides/${g.slug}` }}>
                  {isZh ? g.titleZh : g.titleEn}
                </Link>
              </h2>
              <p>{isZh ? g.summaryZh : g.summaryEn}</p>
            </div>
            <Link
              to="/$"
              params={{ _splat: `guides/${g.slug}` }}
              className="secondary-btn"
            >
              {t.readGuide} →
            </Link>
          </article>
        ))}
      </div>
    </main>
  );
}

export function GuideReader({
  guide,
  locale,
}: {
  guide: GuideDoc;
  locale: SiteLocale;
}) {
  const t = labels(locale);
  return (
    <main className="content guide-page">
      <Link to="/$" params={{ _splat: "guides" }} className="back">
        ← {t.procurementGuides}
      </Link>
      <article className="guide-article">
        <p className="eyebrow">
          {guide.updatedAt} · {guide.readMinutes} min
        </p>
        <h1>{guide.title}</h1>
        <p className="intro-lead">{guide.summary}</p>
        {guide.intro.map((p, i) => (
          <p key={i} className="prose">
            {p}
          </p>
        ))}
        {guide.sections.map((s, i) => (
          <section key={i} className="guide-section">
            <h2>{s.heading}</h2>
            {s.paragraphs.map((p, pi) => (
              <p key={pi} className="prose">
                {p}
              </p>
            ))}
            {s.bullets && s.bullets.length > 0 && (
              <ul className="prose-list">
                {s.bullets.map((b, bi) => (
                  <li key={bi}>{b}</li>
                ))}
              </ul>
            )}
          </section>
        ))}

        {guide.tables.length > 0 && (
          <section className="guide-section">
            <h2>{t.keyTables}</h2>
            {guide.tables.map((tbl, ti) => (
              <div key={ti} className="table-wrap">
                <h3>{tbl.title}</h3>
                <table>
                  <thead>
                    <tr>
                      {tbl.headers.map((h, hi) => (
                        <th key={hi}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {tbl.rows.map((row, ri) => (
                      <tr key={ri}>
                        {row.map((cell, ci) => (
                          <td key={ci}>{cell}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </section>
        )}

        <section className="guide-section case-study">
          <h2>{guide.caseStudy.title}</h2>
          {guide.caseStudy.paragraphs.map((p, i) => (
            <p key={i} className="prose">
              {p}
            </p>
          ))}
        </section>

        <section className="guide-section">
          <h2>{t.faqs}</h2>
          <div className="faq-list">
            {guide.faqs.map((faq, i) => (
              <details key={i} className="faq-item">
                <summary>{faq.q}</summary>
                <p className="prose">{faq.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="guide-section">
          <h2>{t.officialSources}</h2>
          <ul className="prose-list">
            {guide.sources.map((src, i) => (
              <li key={i}>
                <a href={src.url} target="_blank" rel="noopener noreferrer">
                  {src.label} ↗
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section className="disclaimer-band">
          <strong>{t.disclaimerTitle}:</strong> {t.disclaimerBody}
        </section>
      </article>
    </main>
  );
}

export function PricingPage({ locale }: { locale: SiteLocale }) {
  const t = labels(locale);
  const { account, startCheckout, startGoogleSignIn } = usePracticeAccount();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    trackEvent("pricing_view", "pricing");
  }, []);

  async function handleBuy(plan: "pro" | "featured") {
    setError("");
    setBusy(true);
    trackEvent("checkout_started", plan);
    const res = await startCheckout(plan);
    if (!res.ok) {
      setError(res.error ?? "Unable to start checkout.");
      setBusy(false);
    }
  }

  const isZh = locale === "zh" || locale === "zh-tw";

  return (
    <main className="content detail">
      <Link to="/" className="back">
        ← {t.back}
      </Link>
      <h1>{t.pricing}</h1>
      <p className="intro-lead">{t.wbFeat1}</p>

      <div className="pricing-grid">
        <article className="plan-col">
          <div className="plan-body">
            <p className="eyebrow">{t.freeSampleTitle}</p>
            <div className="plan-price-row">
              <strong className="plan-price">$0</strong>
            </div>
            <p className="muted">
              {isZh ? "免费下载" : "Free download"}
            </p>
            <ul className="plan-features">
              <li>{t.wbFeat1}</li>
              <li>{t.freeSampleTitle}</li>
              <li>{t.wbFeat3}</li>
            </ul>
          </div>
          <a
            href="/api/export/sample"
            className="secondary-btn plan-cta"
            onClick={() => trackEvent("sample_download", "pricing")}
          >
            {t.downloadSample}
          </a>
        </article>

        {/* Pro 档：展示原价划线、WELCOME25 自动减 25% 折后价、具体交付物与 14 天退款保障 */}
        <article className="plan-col plan-highlight">
          <div className="plan-body">
            <div className="plan-head-row">
              <p className="eyebrow">{t.fullWorkbook}</p>
              <span className="promo-pill">WELCOME25 · 25% OFF</span>
            </div>
            <div className="plan-price-row">
              <del className="plan-price-was">{fmtUsd(PRO_REGULAR_USD)}</del>
              <strong className="plan-price">{fmtUsd(PRO_SALE_USD)}</strong>
            </div>
            <p className="muted">{t.oneTime}</p>
            <ul className="plan-features">
              <li>{t.wbFeat2}</li>
              <li>{t.wbFeat3}</li>
              <li>{t.wbFeat4}</li>
              <li>{t.wbFeat5}</li>
              <li>
                {isZh
                  ? "14 天退款保障 · 结账前无需先登录账号"
                  : "14-day refund guarantee · No sign-in needed before checkout"}
              </li>
            </ul>
          </div>
          {account.active ? (
            <a
              href="/api/export/workbook"
              className="primary plan-cta"
              onClick={() => trackEvent("export_download", "pricing")}
            >
              {t.fullWorkbook} ({items.length})
            </a>
          ) : (
            // 免前置登录直接发起结账，自动应用 WELCOME25
            <button
              type="button"
              className="primary plan-cta"
              disabled={busy}
              onClick={() => handleBuy("pro")}
            >
              {t.buyWorkbook} · {fmtUsd(PRO_SALE_USD)}
            </button>
          )}
        </article>

        {/* Featured 档：展示原价划线、FOUNDER30 自动减 30% 折后价、B2B 交付物与退款保障 */}
        <article className="plan-col">
          <div className="plan-body">
            <div className="plan-head-row">
              <p className="eyebrow">{t.vendorPriorityTitle}</p>
              <span className="promo-pill promo-pill-ink">FOUNDER30 · 30% OFF</span>
            </div>
            <div className="plan-price-row">
              <del className="plan-price-was">{fmtUsd(FEATURED_REGULAR_USD)}</del>
              <strong className="plan-price">{fmtUsd(FEATURED_SALE_USD)}</strong>
            </div>
            <p className="muted">{t.oneTime}</p>
            <ul className="plan-features">
              <li>{t.vendorFeat1}</li>
              <li>{t.vendorFeat2}</li>
              <li>{t.vendorFeat3}</li>
              <li>
                {isZh
                  ? "14 天退款保障 · 未通过审核全额退回"
                  : "14-day refund guarantee · Full refund if declined"}
              </li>
            </ul>
          </div>
          <Link
            to="/$"
            params={{ _splat: "submit" }}
            className="secondary-btn plan-cta"
          >
            {t.submitOrClaim} · {fmtUsd(FEATURED_SALE_USD)}
          </Link>
        </article>
      </div>

      {/* 无边框浅底 WindSeed 全站通年卡提示区 */}
      <section className="all-access-band" aria-label="WindSeed All-Access Membership">
        <div className="all-access-copy">
          <span className="promo-pill">WELCOME25 · SAVE 57%</span>
          <h2>WindSeed All-Access Membership — $6.19/mo</h2>
          <p>
            {isZh
              ? "使用 WELCOME25 按年计费（原价 $99/yr · 立省 57% · 解锁价值 $2,548 的 128 款 Pro 产品，包含 PracticeSanderling Pro）。"
              : "Billed yearly with WELCOME25 ($99/yr regular · Save 57% · unlocks 128 Pro products worth $2,548, including PracticeSanderling Pro)."}
          </p>
        </div>
        <a
          href={ALL_ACCESS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="primary all-access-cta"
        >
          {isZh ? "查看全站通会员 ↗" : "Explore All-Access ↗"}
        </a>
      </section>

      {!account.loggedIn && (
        <p className="auth-note">
          <button
            type="button"
            className="link-btn"
            onClick={() => startGoogleSignIn()}
          >
            {t.googleSignIn}
          </button>
        </p>
      )}
      {error && <p className="error-msg">{error}</p>}
      <p className="note">{t.note}</p>
    </main>
  );
}

export function SubmitPage({ locale }: { locale: SiteLocale }) {
  const t = labels(locale);
  const { account, startGoogleSignIn, startCheckout } = usePracticeAccount();
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [topic, setTopic] = useState("Practice management");
  const [summary, setSummary] = useState("");
  const [offer, setOffer] = useState("");
  const [tier, setTier] = useState<"standard" | "badge" | "featured">("standard");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErr("");
    setMsg("");
    if (!account.loggedIn) {
      startGoogleSignIn();
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name, website, topic, summary, offer, tier }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        id?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setErr(data.error ?? "Submission failed.");
        setBusy(false);
        return;
      }
      trackEvent("vendor_submitted", tier);
      if (tier === "featured" && data.id) {
        const pay = await startCheckout("featured", data.id);
        if (!pay.ok) setErr(pay.error ?? "Checkout could not start.");
      } else {
        setMsg(t.submissionSaved);
        setName("");
        setWebsite("");
        setSummary("");
        setOffer("");
      }
    } catch {
      setErr("Network error.");
    }
    setBusy(false);
  }

  return (
    <main className="content detail">
      <Link to="/" className="back">
        ← {t.back}
      </Link>
      <h1>{t.submitOrClaim}</h1>
      <p className="intro-lead">{t.vendorFeat3}</p>

      {!account.loggedIn && (
        <div className="signin-strip">
          <button
            type="button"
            className="primary"
            onClick={() => startGoogleSignIn()}
          >
            {t.googleSignIn}
          </button>
        </div>
      )}

      <form className="desk-form" onSubmit={onSubmit}>
        <label>
          {t.toolName}
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Example Ledger"
          />
        </label>
        <label>
          {t.officialWebsite}
          <input
            required
            type="url"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            placeholder="https://example.com/"
          />
        </label>
        <label>
          {t.category}
          <input
            required
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          />
        </label>
        <label>
          {t.shortDescription}
          <textarea
            required
            rows={4}
            minLength={10}
            maxLength={600}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
          />
        </label>
        <label>
          {t.listingTier}
          <div className="tier-radios">
            <label className="radio-line">
              <input
                type="radio"
                name="tier"
                checked={tier === "standard"}
                onChange={() => setTier("standard")}
              />
              {t.tierStandard}
            </label>
            <label className="radio-line">
              <input
                type="radio"
                name="tier"
                checked={tier === "badge"}
                onChange={() => setTier("badge")}
              />
              {t.tierBadge}
            </label>
            <label className="radio-line">
              <input
                type="radio"
                name="tier"
                checked={tier === "featured"}
                onChange={() => setTier("featured")}
              />
              {t.tierFeatured}
            </label>
          </div>
        </label>
        <button type="submit" className="primary" disabled={busy}>
          {t.sendSubmission}
        </button>
        {msg && <p className="success-msg">{msg}</p>}
        {err && <p className="error-msg">{err}</p>}
      </form>
    </main>
  );
}

interface PresetRow {
  id: string;
  label: string;
  seats: number;
  clients: number;
  billing_cycle: string;
  slugs_json: string;
}

interface SubRow {
  id: string;
  name: string;
  website: string;
  tier: string;
  status: string;
}

export function AccountPage({ locale }: { locale: SiteLocale }) {
  const t = labels(locale);
  const { account, startGoogleSignIn, signOut } = usePracticeAccount();
  const [presets, setPresets] = useState<PresetRow[]>([]);
  const [subs, setSubs] = useState<SubRow[]>([]);
  const [labelText, setLabelText] = useState("Q1 8-seat stack");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!account.loggedIn) return;
    fetch("/api/presets", { credentials: "include" })
      .then((r) => (r.ok ? (r.json() as Promise<{ items?: PresetRow[] }>) : { items: [] }))
      .then((d) => setPresets(d.items ?? []))
      .catch(() => {});
    fetch("/api/submissions", { credentials: "include" })
      .then((r) => (r.ok ? (r.json() as Promise<{ items?: SubRow[] }>) : { items: [] }))
      .then((d) => setSubs(d.items ?? []))
      .catch(() => {});
  }, [account.loggedIn]);

  async function savePreset() {
    setNote("");
    const res = await fetch("/api/presets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        label: labelText,
        seats: 8,
        clients: 150,
        billingCycle: "annual",
        slugs: ["karbon", "pixie"],
      }),
    });
    const d = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
    };
    if (!res.ok || !d.ok) {
      setNote(d.error ?? "Unlock Pro to save presets.");
      return;
    }
    trackEvent("budget_saved", "account");
    const list = await fetch("/api/presets", { credentials: "include" }).then(
      (r) => r.json(),
    ) as { items?: PresetRow[] };
    setPresets(list.items ?? []);
  }

  return (
    <main className="content detail">
      <Link to="/" className="back">
        ← {t.back}
      </Link>
      <h1>{t.account}</h1>

      {!account.loggedIn ? (
        <div className="signin-strip">
          <p className="intro-lead">{t.wbFeat5}</p>
          <button
            type="button"
            className="primary"
            onClick={() => startGoogleSignIn()}
          >
            {t.googleSignIn}
          </button>
        </div>
      ) : (
        <div className="account-sections">
          <section className="account-bar">
            <div>
              <strong>{account.email}</strong>
              <p className="muted">
                Plan: {account.active ? "Pro Workbook" : "Free"}
              </p>
            </div>
            <button type="button" className="secondary-btn" onClick={signOut}>
              {t.signOut}
            </button>
          </section>

          <section className="guide-section">
            <h2>{t.savedBudgets}</h2>
            <div className="preset-create">
              <input
                value={labelText}
                onChange={(e) => setLabelText(e.target.value)}
                aria-label={t.presetName}
              />
              <button type="button" className="primary" onClick={savePreset}>
                {t.saveCurrentBudget}
              </button>
            </div>
            {note && <p className="error-msg">{note}</p>}
            {presets.length === 0 ? (
              <p className="muted">{t.noSavedBudgets}</p>
            ) : (
              <ul className="prose-list">
                {presets.map((p) => (
                  <li key={p.id}>
                    <strong>{p.label}</strong> · {p.seats} {t.seats} ·{" "}
                    {p.clients} {t.clients} ({p.billing_cycle})
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="guide-section">
            <h2>{t.yourSubmissions}</h2>
            {subs.length === 0 ? (
              <p className="muted">{t.noSubmissions}</p>
            ) : (
              <ul className="prose-list">
                {subs.map((s) => (
                  <li key={s.id}>
                    <strong>{s.name}</strong> · {s.tier} · {s.status}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </main>
  );
}

export function PolicyPage({
  kind,
  locale,
  credits = [],
}: {
  kind: "privacy" | "terms" | "refund" | "media-credits";
  locale: SiteLocale;
  credits?: MediaCreditRow[];
}) {
  const t = labels(locale);
  if (kind === "media-credits") {
    return (
      <main className="content detail">
        <Link to="/" className="back">
          ← {t.back}
        </Link>
        <h1>{t.mediaCredits}</h1>
        <p className="prose">
          Product icons and website preview screenshots are collected strictly
          for identification and comparison across {items.length} listed tools (
          {pricedItems.length} with verified published pricing). Email or submit
          a removal request if your company wants an updated asset or removal.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Tool</th>
                <th>Official URL</th>
                <th>Checked</th>
              </tr>
            </thead>
            <tbody>
              {credits.map((row) => (
                <tr key={row.slug}>
                  <td>{row.name}</td>
                  <td>
                    <a
                      href={row.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {row.websiteUrl}
                    </a>
                  </td>
                  <td>{row.checkedAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    );
  }

  const copy = {
    privacy: {
      title: t.privacy,
      paragraphs: [
        "PracticeSanderling stores only the minimum information required to operate Google sign-in sessions, saved budget presets, vendor submissions, and aggregate privacy-preserving product metrics.",
        "We do not sell client lists or accounting firm contact data. Payment processing is handled directly by Dodo Payments via Windseed.",
      ],
    },
    terms: {
      title: t.terms,
      paragraphs: [
        t.disclaimerBody,
        "Published pricing figures reflect publicly accessible vendor pages checked on 2026-12-20. Vendors may change tiers, add-ons, or promotional terms at any time; written vendor quotes always govern purchasing decisions.",
      ],
    },
    refund: {
      title: t.refund,
      paragraphs: [
        "Because the Pro procurement workbook ($12 regular, $9 with WELCOME25) is immediately downloadable, refunds are handled within 14 days if the workbook fails to open or differs materially from the described contents.",
        "Vendor priority reviews ($29 regular, $20.30 with FOUNDER30) cover editorial review processing and are refunded in full within 14 days if a listing is declined prior to publication.",
      ],
    },
  }[kind];

  return (
    <main className="content detail">
      <Link to="/" className="back">
        ← {t.back}
      </Link>
      <h1>{copy.title}</h1>
      {copy.paragraphs.map((p, i) => (
        <p key={i} className="prose">
          {p}
        </p>
      ))}
    </main>
  );
}

export function FeedbackModal({
  open,
  onClose,
  locale,
}: {
  open: boolean;
  onClose: () => void;
  locale: SiteLocale;
}) {
  const t = labels(locale);
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  async function send(e: FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        submissionId: crypto.randomUUID(),
        message,
        email,
        locale,
        category: "other",
        website: "",
      }),
    });
    if (res.ok) {
      trackEvent("feedback_sent", "modal");
      setStatus(t.feedbackSent);
      setMessage("");
    } else {
      setStatus("Could not send feedback right now.");
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="shortlist-heading">
          <h2>{t.sendFeedback}</h2>
          <button type="button" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <form className="desk-form" onSubmit={send}>
          <label>
            {t.yourMessage}
            <textarea
              required
              minLength={5}
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </label>
          <label>
            {t.optionalEmail}
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <button type="submit" className="primary">
            {t.sendFeedback}
          </button>
          {status && <p className="success-msg">{status}</p>}
        </form>
      </div>
    </div>
  );
}
