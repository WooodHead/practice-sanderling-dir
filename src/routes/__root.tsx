import { useEffect, useState, useRef, lazy, Suspense } from "react";
import {
  createRootRouteWithContext,
  HeadContent,
  Outlet,
  Scripts,
  useRouterState,
  Link,
} from "@tanstack/react-router";
import {
  LOCALE_DESCRIPTORS,
  localizePath,
  type SiteLocale,
} from "../lib/i18n-prefix-seo";
import { labels, loadLabels, registerLabels } from "../lib/labels";
import { Missing } from "../components/directory";
import { initTelemetry } from "../lib/telemetry";
import css from "../styles/site.css?url";

const FeedbackModal = lazy(() =>
  import("../components/feedback").then((m) => ({ default: m.FeedbackModal })),
);

export const Route = createRootRouteWithContext<{
  getLocale: () => SiteLocale;
}>()({
  loader: ({ context }) => loadLabels(context.getLocale()),
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { property: "og:site_name", content: "PracticeSanderling" },
    ],
    links: [
      { rel: "stylesheet", href: css },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
    ],
  }),
  notFoundComponent: Missing,
  component: Root,
});

function Root() {
  const data = Route.useLoaderData();
  registerLabels(data);
  const locale = data.locale;
  const t = labels(locale);
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const langRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    initTelemetry();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && langRef.current?.open) {
        langRef.current.open = false;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <html lang={LOCALE_DESCRIPTORS[locale].htmlLang}>
      <head>
        <HeadContent />
      </head>
      <body>
        <header className="site-header">
          <div className="header-inner">
            <Link to="/" className="wordmark">
              <img src="/logo.png" width="34" height="34" alt="" />
              <span>Practice</span>Sanderling
            </Link>
            <nav aria-label="Main navigation">
              <Link to="/">{t.all}</Link>
              <Link to="/$" params={{ _splat: "compare" }}>
                {t.compare}
              </Link>
              <Link to="/$" params={{ _splat: "budget" }}>
                {t.budgets}
              </Link>
              <Link to="/$" params={{ _splat: "guides" }}>
                {t.guides}
              </Link>
              <Link to="/$" params={{ _splat: "pricing" }}>
                {t.pricing}
              </Link>
              <Link to="/$" params={{ _splat: "submit" }}>
                {t.submit}
              </Link>
              <Link to="/$" params={{ _splat: "account" }}>
                {t.account}
              </Link>
            </nav>
            <details className="languages" ref={langRef}>
              <summary>
                {LOCALE_DESCRIPTORS[locale].nativeLabel || locale}
              </summary>
              <div>
                {Object.entries(LOCALE_DESCRIPTORS).map(([code, info]) => (
                  <a
                    key={code}
                    href={localizePath(path, code as SiteLocale)}
                    lang={info.htmlLang}
                  >
                    {info.nativeLabel || code}
                  </a>
                ))}
              </div>
            </details>
          </div>
        </header>
        <Outlet />
        <footer>
          <div className="footer-top">
            <strong>PracticeSanderling</strong>
            <span>{t.disclaimerBody}</span>
          </div>
          <nav className="footer-links" aria-label="Footer links">
            <Link to="/$" params={{ _splat: "pricing" }}>
              {t.pricing}
            </Link>
            <Link to="/$" params={{ _splat: "submit" }}>
              {t.submit}
            </Link>
            <Link to="/$" params={{ _splat: "privacy" }}>
              {t.privacy}
            </Link>
            <Link to="/$" params={{ _splat: "terms" }}>
              {t.terms}
            </Link>
            <Link to="/$" params={{ _splat: "refund" }}>
              {t.refund}
            </Link>
            <Link to="/$" params={{ _splat: "media-credits" }}>
              {t.mediaCredits}
            </Link>
            <button type="button" onClick={() => setFeedbackOpen(true)}>
              {t.sendFeedback}
            </button>
          </nav>
          <nav className="footer-locales" aria-label="Languages">
            {Object.entries(LOCALE_DESCRIPTORS).map(([code, l]) => (
              <a
                key={code}
                href={localizePath(path, code as SiteLocale)}
                lang={l.htmlLang}
              >
                {l.nativeLabel || code}
              </a>
            ))}
          </nav>
        </footer>
        {feedbackOpen && (
          <Suspense fallback={null}>
            <FeedbackModal
              open={feedbackOpen}
              onClose={() => setFeedbackOpen(false)}
              locale={locale}
            />
          </Suspense>
        )}
        <Scripts />
      </body>
    </html>
  );
}
