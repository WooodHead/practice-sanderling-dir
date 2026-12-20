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
import css from "../styles/site.css?url";
export const Route = createRootRouteWithContext<{
  getLocale: () => SiteLocale;
}>()({
  loader: ({ context }) => loadLabels(context.getLocale()),
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "robots", content: "noindex,nofollow" },
    ],
    links: [
      { rel: "stylesheet", href: css },
      { rel: "icon", href: "/logo.png" },
    ],
  }),
  notFoundComponent: Missing,
  component: Root,
});
function Root() {
  const data = Route.useLoaderData();
  registerLabels(data);
  const locale = data.locale,
    t = labels(locale),
    path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <html lang={LOCALE_DESCRIPTORS[locale].htmlLang}>
      <head>
        <HeadContent />
      </head>
      <body>
        <header className="site-header">
          <div className="header-inner">
            <Link to="/" className="wordmark">
              <img src="/logo.png" width="36" height="36" alt="" />
              <span>Practice</span>Sanderling
            </Link>
            <nav>
              <Link to="/">{t.all}</Link>
              <Link to="/$" params={{ _splat: "compare" }}>
                {t.compare}
              </Link>
            </nav>
            <details className="languages">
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
          <div>
            <strong>PracticeSanderling</strong>
            <span>{t.local}</span>
          </div>
          <nav>
            {Object.entries(LOCALE_DESCRIPTORS).map(([code, l]) => (
              <a key={code} href={localizePath(path, code as SiteLocale)}>
                {l.nativeLabel || code}
              </a>
            ))}
          </nav>
        </footer>
        <Scripts />
      </body>
    </html>
  );
}
