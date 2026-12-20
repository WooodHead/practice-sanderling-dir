import handler from "@tanstack/react-start/server-entry";
import { buildLegacyLangRedirectResponse } from "../lib/i18n-prefix-seo";
export default {
  async fetch(request: Request, env: { ASSETS: Fetcher }) {
    const redirect = buildLegacyLangRedirectResponse(request);
    if (redirect) return redirect;
    const { pathname } = new URL(request.url);
    if (pathname === "/robots.txt")
      return new Response("User-agent: *\nDisallow: /\n");
    if (/\.(png|jpg|webp|ico|woff2|js|css)$/.test(pathname))
      return env.ASSETS.fetch(request);
    const response = await handler.fetch(request);
    const headers = new Headers(response.headers);
    headers.set("X-Robots-Tag", "noindex, nofollow");
    return new Response(response.body, { status: response.status, headers });
  },
};
