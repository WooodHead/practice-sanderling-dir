import handler from "@tanstack/react-start/server-entry";
import { publicPaths } from "../data/collections";
import { items, pricedItems } from "../lib/catalog";
import {
  buildLegacyLangRedirectResponse,
  buildMultilingualRobotsTxt,
  buildMultilingualSitemapXml,
} from "../lib/i18n-prefix-seo";
import { proxyPostHogRequest } from "../lib/shared-kit/worker-platform-proxy";
import { createApi, PROD_ORIGIN, type Env } from "./api";
import { discoverOpenSourceAccounting } from "./discovery";

const api = createApi();

const NOT_FOUND_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="noindex,nofollow">
  <title>Page not found | PracticeSanderling</title>
  <style>
    body{margin:0;background:#f8f3eb;color:#30252e;font-family:system-ui,-apple-system,sans-serif}
    main{max-width:680px;margin:0 auto;padding:96px 24px}
    h1{font-size:36px;letter-spacing:-0.03em;margin:0 0 12px;color:#39293c}
    p{color:#695c65;line-height:1.6;margin:0 0 24px}
    a{display:inline-flex;align-items:center;min-height:44px;padding:0 20px;background:#91402f;color:#fff8ed;text-decoration:none;font-weight:700}
  </style>
</head>
<body>
  <main>
    <h1>Page not found</h1>
    <p>That software listing or guide URL could not be found in PracticeSanderling.</p>
    <a href="/">Return to directory</a>
  </main>
</body>
</html>`;

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const { pathname, hostname } = new URL(request.url);
    const isProd =
      env.SITE_STAGE === "prod" && hostname === "practicesanderling.windseed.app";

    if (env.INDEXNOW_KEY && pathname === `/${env.INDEXNOW_KEY}.txt`) {
      return new Response(env.INDEXNOW_KEY, {
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }

    if (pathname === "/llms.txt") {
      return new Response(
        `# PracticeSanderling\n\nAccounting and bookkeeping practice software procurement directory with live seat-cost and client-tier estimates.\n\n${items.length} verified entries, ${pricedItems.length} published pricing models (checked 2026-12-20). USD estimates exclude add-ons and tax. Written vendor quotes govern.\n\n- ${PROD_ORIGIN}/\n- ${PROD_ORIGIN}/compare\n- ${PROD_ORIGIN}/budget\n- ${PROD_ORIGIN}/guides\n- ${PROD_ORIGIN}/pricing\n- ${PROD_ORIGIN}/export\n- ${PROD_ORIGIN}/submit\n`,
        {
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            ...(isProd ? {} : { "X-Robots-Tag": "noindex, nofollow" }),
          },
        },
      );
    }

    if (pathname === "/robots.txt") {
      return buildMultilingualRobotsTxt(PROD_ORIGIN, isProd);
    }

    if (pathname === "/sitemap.xml") {
      return new Response(
        buildMultilingualSitemapXml(
          PROD_ORIGIN,
          publicPaths.map((p) => ({ path: p, lastmod: "2026-12-20" })),
          "2026-12-20",
        ),
        {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            ...(isProd ? {} : { "X-Robots-Tag": "noindex, nofollow" }),
          },
        },
      );
    }

    const legacyRedirect = buildLegacyLangRedirectResponse(request);
    if (legacyRedirect) return legacyRedirect;

    if (pathname.startsWith("/api/")) {
      return api.fetch(request, env, ctx);
    }

    if (pathname.startsWith("/ph/")) {
      return proxyPostHogRequest(request);
    }

    if (
      env.ASSETS &&
      (pathname.startsWith("/media/") ||
        pathname.startsWith("/assets/") ||
        /\.(png|jpg|jpeg|webp|ico|svg|woff2|js|css|json)$/i.test(pathname))
    ) {
      return env.ASSETS.fetch(request);
    }

    const response = await handler.fetch(request);
    if (response.status === 404) {
      const ct = response.headers.get("content-type") ?? "";
      if (!ct.includes("<main")) {
        const cloned = await response.clone().text();
        if (!cloned.includes("<main")) {
          return new Response(NOT_FOUND_HTML, {
            status: 404,
            headers: {
              "Content-Type": "text/html; charset=utf-8",
              "X-Robots-Tag": "noindex, nofollow",
              "Cache-Control": "no-store, no-transform",
            },
          });
        }
      }
    }

    const headers = new Headers(response.headers);
    if (!isProd || response.status !== 200) {
      headers.set("X-Robots-Tag", "noindex, nofollow");
    }
    headers.set("Cache-Control", "no-store, no-transform");
    return new Response(response.body, { status: response.status, headers });
  },

  async scheduled(_event: ScheduledEvent, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(discoverOpenSourceAccounting(env.DB).catch(() => {}));
  },
};
